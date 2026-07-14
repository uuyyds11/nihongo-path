import {
  claimListeningLoopEvent,
  ensureListeningProgress,
  getListeningProgress,
  getListeningProgressForUpdate,
  insertListeningLoopStageCompletion,
  listPriorityListeningProgress,
  saveListeningLoopProgress,
} from "@/lib/db/repositories/listening-repository";
import { withTransaction } from "@/lib/db/transaction";
import { listeningCatalog } from "@/lib/listening/catalog";
import {
  buildListeningLoopView,
  completeLoopStage,
  nextLoopPhase,
  phasesForStage,
} from "@/lib/listening/loop-schedule";
import type {
  ListeningDifficultyRating,
  ListeningLoopAction,
  ListeningProgressRecord,
  ListeningTrack,
} from "@/lib/listening/types";

const localUserId = "local-user";
const validActions = new Set<ListeningLoopAction>([
  "start_stage",
  "set_difficulty",
  "set_sentence",
  "advance_phase",
]);
const validDifficultyRatings = new Set<ListeningDifficultyRating>([
  "easy",
  "suitable",
  "hard",
]);

const productionService = createListeningLoopService({
  repository: {
    claimListeningLoopEvent,
    ensureListeningProgress,
    getListeningProgress,
    getListeningProgressForUpdate,
    insertListeningLoopStageCompletion,
    listPriorityListeningProgress,
    saveListeningLoopProgress,
  },
  transaction: withTransaction,
  catalog: listeningCatalog,
  now: () => new Date(),
});

export class ListeningLoopError extends Error {
  readonly status: number;
  readonly dueAt: string | null;

  constructor(message: string, status = 400, dueAt: string | null = null) {
    super(message);
    this.name = "ListeningLoopError";
    this.status = status;
    this.dueAt = dueAt;
  }
}

export function applyListeningLoopAction(input: {
  knowledgeItemId: string;
  action: unknown;
  value: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.applyAction({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

export function getPriorityListeningLoop(userId = localUserId) {
  return productionService.getPriority({ userId });
}

type LoopRepository<C> = {
  claimListeningLoopEvent(
    connection: C,
    input: {
      idempotencyKey: string;
      userId: string;
      knowledgeItemId: string;
      action: string;
      occurredAt: string;
    },
  ): Promise<boolean>;
  ensureListeningProgress(
    connection: C,
    input: { userId: string; knowledgeItemId: string; occurredAt: string },
  ): Promise<void>;
  getListeningProgress(
    connection: C,
    userId: string,
    knowledgeItemId: string,
  ): Promise<ListeningProgressRecord | undefined>;
  getListeningProgressForUpdate(
    connection: C,
    userId: string,
    knowledgeItemId: string,
  ): Promise<ListeningProgressRecord | undefined>;
  saveListeningLoopProgress(
    connection: C,
    progress: ListeningProgressRecord,
  ): Promise<void>;
  insertListeningLoopStageCompletion(
    connection: C,
    input: {
      userId: string;
      knowledgeItemId: string;
      loopCycle: number;
      loopStage: ListeningProgressRecord["loopStage"];
      completedAt: string;
    },
  ): Promise<void>;
  listPriorityListeningProgress(
    connection: C,
    userId: string,
    now: string,
  ): Promise<ListeningProgressRecord | undefined>;
};

interface ListeningLoopServiceDependencies<C> {
  repository: LoopRepository<C>;
  transaction<T>(work: (connection: C) => Promise<T>): Promise<T>;
  catalog: ListeningTrack[];
  now(): Date;
}

export function createListeningLoopServiceForTests<C>(
  dependencies: ListeningLoopServiceDependencies<C>,
) {
  return createListeningLoopService(dependencies);
}

function createListeningLoopService<C>(
  dependencies: ListeningLoopServiceDependencies<C>,
) {
  const trackById = new Map(
    dependencies.catalog.map((track) => [track.knowledgeItemId, track]),
  );

  return {
    applyAction(input: {
      userId: string;
      knowledgeItemId: string;
      action: unknown;
      value: unknown;
      idempotencyKey: string;
    }) {
      const track = requireTrack(trackById, input.knowledgeItemId);
      const action = requireAction(input.action);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const occurredAt = dependencies.now().toISOString();

      // 幂等键、行锁、阶段历史和当前状态必须处于同一事务。
      // 任一写入失败都会整体回滚，避免出现“已经排期但没有完成记录”的半状态。
      return dependencies.transaction(async (connection) => {
        const claimed = await dependencies.repository.claimListeningLoopEvent(
          connection,
          {
            idempotencyKey,
            userId: input.userId,
            knowledgeItemId: track.knowledgeItemId,
            action,
            occurredAt,
          },
        );
        if (!claimed) {
          const duplicateProgress =
            await dependencies.repository.getListeningProgress(
              connection,
              input.userId,
              track.knowledgeItemId,
            );
          if (!duplicateProgress) {
            throw new ListeningLoopError("重复请求缺少可恢复的训练进度。", 409);
          }
          return { duplicate: true, progress: duplicateProgress };
        }

        await dependencies.repository.ensureListeningProgress(connection, {
          userId: input.userId,
          knowledgeItemId: track.knowledgeItemId,
          occurredAt,
        });
        const current =
          await dependencies.repository.getListeningProgressForUpdate(
            connection,
            input.userId,
            track.knowledgeItemId,
          );
        if (!current) {
          throw new ListeningLoopError("听力闭环进度初始化失败。", 500);
        }

        const next = applyActionToProgress({
          progress: current,
          track,
          action,
          value: input.value,
          occurredAt,
        });
        if (isStageCompletion(current, next)) {
          await dependencies.repository.insertListeningLoopStageCompletion(
            connection,
            {
              userId: current.userId,
              knowledgeItemId: current.knowledgeItemId,
              loopCycle: current.loopCycle,
              loopStage: current.loopStage,
              completedAt: occurredAt,
            },
          );
        }
        await dependencies.repository.saveListeningLoopProgress(connection, next);
        return { duplicate: false, progress: next };
      });
    },

    getPriority(input: { userId: string }) {
      const now = dependencies.now().toISOString();
      return dependencies.transaction(async (connection) => {
        const progress =
          await dependencies.repository.listPriorityListeningProgress(
            connection,
            input.userId,
            now,
          );
        if (!progress) return undefined;
        const track = trackById.get(progress.knowledgeItemId);
        return track
          ? {
              track,
              progress,
              loop: buildListeningLoopView(progress, dependencies.now()),
            }
          : undefined;
      });
    },
  };
}

function applyActionToProgress(input: {
  progress: ListeningProgressRecord;
  track: ListeningTrack;
  action: ListeningLoopAction;
  value: unknown;
  occurredAt: string;
}): ListeningProgressRecord {
  switch (input.action) {
    case "start_stage":
      return startStage(input.progress, input.occurredAt);
    case "set_difficulty":
      return setDifficulty(input.progress, input.value, input.occurredAt);
    case "set_sentence":
      return setSentence(
        input.progress,
        input.track,
        input.value,
        input.occurredAt,
      );
    case "advance_phase":
      return advancePhase(input.progress, input.occurredAt);
  }
}

function startStage(
  progress: ListeningProgressRecord,
  occurredAt: string,
): ListeningProgressRecord {
  if (progress.loopStatus === "passed") {
    throw new ListeningLoopError("该材料已经完成 D28 通关。", 409);
  }
  if (progress.loopStatus === "in_progress") return progress;
  if (
    progress.loopStatus === "scheduled" &&
    progress.nextLoopReviewAt &&
    progress.nextLoopReviewAt > occurredAt
  ) {
    throw new ListeningLoopError(
      "本阶段尚未到期。",
      409,
      progress.nextLoopReviewAt,
    );
  }
  return touch(progress, occurredAt, {
    loopStatus: "in_progress",
    loopPhase: phasesForStage(progress.loopStage)[0],
    loopStageStartedAt: occurredAt,
    nextLoopReviewAt: null,
  });
}

function setDifficulty(
  progress: ListeningProgressRecord,
  value: unknown,
  occurredAt: string,
): ListeningProgressRecord {
  requireInProgress(progress);
  if (progress.loopStage !== "initial" || progress.loopPhase !== "blind_listening") {
    throw new ListeningLoopError("只能在初学盲听阶段记录难度。", 409);
  }
  if (
    typeof value !== "string" ||
    !validDifficultyRatings.has(value as ListeningDifficultyRating)
  ) {
    throw new ListeningLoopError("盲听难度无效。");
  }
  return touch(progress, occurredAt, {
    difficultyRating: value as ListeningDifficultyRating,
  });
}

function setSentence(
  progress: ListeningProgressRecord,
  track: ListeningTrack,
  value: unknown,
  occurredAt: string,
): ListeningProgressRecord {
  requireInProgress(progress);
  if (progress.loopPhase !== "intensive_listening") {
    throw new ListeningLoopError("只能在逐句精听阶段保存句子位置。", 409);
  }
  const index = Number(value);
  if (!Number.isInteger(index) || index < 0 || index >= track.sentences.length) {
    throw new ListeningLoopError("句子位置无效。");
  }
  return touch(progress, occurredAt, { currentSentenceIndex: index });
}

function advancePhase(
  progress: ListeningProgressRecord,
  occurredAt: string,
): ListeningProgressRecord {
  requireInProgress(progress);
  if (
    progress.loopStage === "initial" &&
    progress.loopPhase === "blind_listening" &&
    progress.difficultyRating === null
  ) {
    throw new ListeningLoopError("请先选择本次盲听难度。", 409);
  }

  const nextPhase = nextLoopPhase(progress.loopStage, progress.loopPhase);
  if (nextPhase) {
    return touch(progress, occurredAt, { loopPhase: nextPhase });
  }

  const completion = completeLoopStage(progress.loopStage, new Date(occurredAt));
  if (!completion.nextStage) {
    return touch(progress, occurredAt, {
      loopStatus: "passed",
      nextLoopReviewAt: null,
      loopCompletedAt: occurredAt,
      completedSessionCount: progress.completedSessionCount + 1,
    });
  }
  return touch(progress, occurredAt, {
    loopStatus: "scheduled",
    loopStage: completion.nextStage,
    loopPhase: phasesForStage(completion.nextStage)[0],
    currentSentenceIndex: 0,
    loopStageStartedAt: null,
    nextLoopReviewAt: completion.nextReviewAt,
    completedSessionCount: progress.completedSessionCount + 1,
  });
}

function touch(
  progress: ListeningProgressRecord,
  occurredAt: string,
  changes: Partial<ListeningProgressRecord>,
): ListeningProgressRecord {
  return {
    ...progress,
    ...changes,
    lastPracticedAt: occurredAt,
    updatedAt: occurredAt,
  };
}

function isStageCompletion(
  previous: ListeningProgressRecord,
  next: ListeningProgressRecord,
): boolean {
  return (
    previous.loopStatus === "in_progress" &&
    previous.loopPhase === "retelling" &&
    (next.loopStatus === "scheduled" || next.loopStatus === "passed")
  );
}

function requireInProgress(progress: ListeningProgressRecord): void {
  if (progress.loopStatus !== "in_progress") {
    throw new ListeningLoopError("请先开始当前训练阶段。", 409);
  }
}

function requireTrack(
  trackById: Map<string, ListeningTrack>,
  knowledgeItemId: string,
): ListeningTrack {
  const track = trackById.get(knowledgeItemId);
  if (!track) throw new ListeningLoopError("听力材料不存在。", 404);
  return track;
}

function requireAction(value: unknown): ListeningLoopAction {
  if (typeof value !== "string" || !validActions.has(value as ListeningLoopAction)) {
    throw new ListeningLoopError("听力闭环动作无效。");
  }
  return value as ListeningLoopAction;
}

function requireIdempotencyKey(value: string): string {
  if (!value || value.length > 191) {
    throw new ListeningLoopError("幂等键无效。");
  }
  return value;
}
