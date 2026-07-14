import type { PoolConnection } from "mysql2/promise";
import {
  claimListeningEvent,
  getListeningProgress,
  listListeningProgress,
  recordDictationProgress,
  recordListeningEvent,
  recordShadowingProgress,
} from "@/lib/db/repositories/listening-repository";
import { withTransaction } from "@/lib/db/transaction";
import {
  submitAnswer,
  type SubmitAnswerInput,
  type SubmitAnswerResult,
} from "@/lib/learning/answer-service";
import {
  getListeningTrack,
  listeningCatalog,
} from "@/lib/listening/catalog";
import { buildListeningLoopView } from "@/lib/listening/loop-schedule";
import { evaluateDictation } from "@/lib/listening/dictation";
import type {
  DictationResult,
  ListeningEventType,
  ListeningProgressRecord,
  ListeningTrack,
  ListeningTrackSummary,
  ListeningWorkspaceData,
  ShadowingStatus,
} from "@/lib/listening/types";
import { getRetellTaskForListeningSource } from "@/lib/output/catalog";
import { getOutputWorkspace } from "@/lib/output/service";
import type { OutputTask, OutputWorkspaceData } from "@/lib/output/types";

const localUserId = "local-user";
const validEvents = new Set<ListeningEventType>([
  "play",
  "slow_play",
  "reveal_transcript",
  "complete_session",
]);

const productionRepository = {
  claimListeningEvent,
  getListeningProgress,
  listListeningProgress,
  recordDictationProgress,
  recordListeningEvent,
  recordShadowingProgress,
};

const productionService = createListeningService({
  repository: productionRepository,
  transaction: withTransaction,
  submitAnswer,
  catalog: listeningCatalog,
  evaluateDictation,
  getRetellTaskForListeningSource,
  getOutputWorkspace,
  now: () => new Date(),
});

export function getListeningLibrary(
  userId = localUserId,
): Promise<ListeningTrackSummary[]> {
  return productionService.getLibrary({ userId });
}

export function getListeningWorkspace(
  knowledgeItemId: string,
  userId = localUserId,
): Promise<ListeningWorkspaceData | undefined> {
  return productionService.getWorkspace({ userId, knowledgeItemId });
}

export function trackListeningEvent(input: {
  knowledgeItemId: string;
  eventType: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.recordEvent({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

export function submitListeningDictation(input: {
  knowledgeItemId: string;
  submitted: unknown;
  responseTimeMs: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.submitDictation({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

export function submitListeningShadowing(input: {
  knowledgeItemId: string;
  status: unknown;
  responseTimeMs: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.submitShadowing({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

type Repository<C> = {
  claimListeningEvent(
    connection: C,
    input: Parameters<typeof claimListeningEvent>[1],
  ): Promise<boolean>;
  getListeningProgress(
    connection: C,
    userId: string,
    knowledgeItemId: string,
  ): Promise<ListeningProgressRecord | undefined>;
  listListeningProgress(
    connection: C,
    userId: string,
  ): Promise<ListeningProgressRecord[]>;
  recordDictationProgress(
    connection: C,
    input: Parameters<typeof recordDictationProgress>[1],
  ): Promise<void>;
  recordListeningEvent(
    connection: C,
    input: Parameters<typeof recordListeningEvent>[1],
  ): Promise<void>;
  recordShadowingProgress(
    connection: C,
    input: Parameters<typeof recordShadowingProgress>[1],
  ): Promise<void>;
};

interface ListeningServiceDependencies<C> {
  repository: Repository<C>;
  transaction<T>(work: (connection: C) => Promise<T>): Promise<T>;
  submitAnswer(
    input: SubmitAnswerInput,
    options?: {
      afterPersist?: (
        connection: C,
        result: SubmitAnswerResult,
      ) => Promise<void>;
    },
  ): Promise<SubmitAnswerResult>;
  catalog: ListeningTrack[];
  evaluateDictation(expected: string, submitted: string): DictationResult;
  getRetellTaskForListeningSource(sourceId: string): OutputTask | undefined;
  getOutputWorkspace(
    taskId: string,
    userId: string,
  ): Promise<OutputWorkspaceData | undefined>;
  now(): Date;
}

export function createListeningServiceForTests<C>(
  dependencies: ListeningServiceDependencies<C>,
) {
  return createListeningService(dependencies);
}

function createListeningService<C>(
  dependencies: ListeningServiceDependencies<C>,
) {
  const trackById = new Map(
    dependencies.catalog.map((track) => [track.knowledgeItemId, track]),
  );

  const readProgress = (
    userId: string,
    knowledgeItemId: string,
  ): Promise<ListeningProgressRecord> =>
    dependencies.transaction(async (connection) =>
      (
        await dependencies.repository.getListeningProgress(
          connection,
          userId,
          knowledgeItemId,
        )
      ) ?? emptyProgress(userId, knowledgeItemId),
    );

  return {
    getLibrary(input: { userId: string }) {
      return dependencies.transaction(async (connection) => {
        const records = await dependencies.repository.listListeningProgress(
          connection,
          input.userId,
        );
        const progressByItem = new Map(
          records.map((record) => [record.knowledgeItemId, record]),
        );
        return dependencies.catalog.map((track) => ({
          ...track,
          progress:
            progressByItem.get(track.knowledgeItemId) ??
            emptyProgress(input.userId, track.knowledgeItemId),
        }));
      });
    },

    async getWorkspace(input: {
      userId: string;
      knowledgeItemId: string;
    }): Promise<ListeningWorkspaceData | undefined> {
      const track = trackById.get(input.knowledgeItemId);
      if (!track) return undefined;
      const progress = await readProgress(input.userId, track.knowledgeItemId);
      const retellingTask = dependencies.getRetellTaskForListeningSource(
        track.knowledgeItemId,
      );
      if (!retellingTask) {
        throw new Error("该听力材料缺少关联复述任务。");
      }
      const retellingWorkspace = await dependencies.getOutputWorkspace(
        retellingTask.id,
        input.userId,
      );
      if (!retellingWorkspace) {
        throw new Error("该听力材料的复述任务无法加载。");
      }
      const index = dependencies.catalog.findIndex(
        (item) => item.knowledgeItemId === track.knowledgeItemId,
      );
      return {
        ...track,
        progress,
        loop: buildListeningLoopView(progress, dependencies.now()),
        retellingTask: retellingWorkspace,
        nextTrackId:
          dependencies.catalog[index + 1]?.knowledgeItemId ?? null,
      };
    },

    recordEvent(input: {
      userId: string;
      knowledgeItemId: string;
      eventType: unknown;
      idempotencyKey: string;
    }) {
      const track = requireTrack(trackById, input.knowledgeItemId);
      const eventType = requireEventType(input.eventType);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const occurredAt = dependencies.now().toISOString();

      return dependencies.transaction(async (connection) => {
        const claimed = await dependencies.repository.claimListeningEvent(
          connection,
          {
            idempotencyKey,
            userId: input.userId,
            knowledgeItemId: track.knowledgeItemId,
            eventType,
            occurredAt,
          },
        );
        if (claimed) {
          await dependencies.repository.recordListeningEvent(connection, {
            userId: input.userId,
            knowledgeItemId: track.knowledgeItemId,
            eventType,
            occurredAt,
          });
        }
        return {
          duplicate: !claimed,
          progress:
            (
              await dependencies.repository.getListeningProgress(
                connection,
                input.userId,
                track.knowledgeItemId,
              )
            ) ?? emptyProgress(input.userId, track.knowledgeItemId),
        };
      });
    },

    async submitDictation(input: {
      userId: string;
      knowledgeItemId: string;
      submitted: unknown;
      responseTimeMs: unknown;
      idempotencyKey: string;
    }) {
      const track = requireTrack(trackById, input.knowledgeItemId);
      const submitted = requireSubmittedText(input.submitted);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const responseTimeMs = requireResponseTime(input.responseTimeMs);
      const occurredAt = dependencies.now().toISOString();
      const dictation = dependencies.evaluateDictation(
        track.transcript,
        submitted,
      );
      const answer = await dependencies.submitAnswer(
        {
          idempotencyKey,
          userId: input.userId,
          knowledgeItemId: track.knowledgeItemId,
          questionTemplateId: `question-${track.knowledgeItemId}-typed_recall`,
          questionType: "typed_recall",
          phase: "free_practice",
          evaluation: {
            source: "legacy_client",
            isCorrect: dictation.score >= 0.9,
            submittedAnswer: submitted,
          },
          responseTimeMs,
          usedHint: false,
          uncertain: dictation.score < 0.9,
          questionDifficulty: track.difficulty,
          occurredAt,
        },
        {
          afterPersist: (connection) =>
            dependencies.repository.recordDictationProgress(connection, {
              userId: input.userId,
              knowledgeItemId: track.knowledgeItemId,
              score: dictation.score,
              occurredAt,
            }),
        },
      );

      return {
        dictation,
        answer,
        progress: await readProgress(input.userId, track.knowledgeItemId),
      };
    },

    async submitShadowing(input: {
      userId: string;
      knowledgeItemId: string;
      status: unknown;
      responseTimeMs: unknown;
      idempotencyKey: string;
    }) {
      const track = requireTrack(trackById, input.knowledgeItemId);
      const status = requireShadowingStatus(input.status);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const responseTimeMs = requireResponseTime(input.responseTimeMs);
      const occurredAt = dependencies.now().toISOString();
      const answer = await dependencies.submitAnswer(
        {
          idempotencyKey,
          userId: input.userId,
          knowledgeItemId: track.knowledgeItemId,
          questionTemplateId: null,
          questionType: "speaking_self_rating",
          phase: "free_practice",
          evaluation: {
            source: "legacy_client",
            isCorrect: status === "steady",
            submittedAnswer: status,
          },
          responseTimeMs,
          usedHint: false,
          uncertain: status !== "steady",
          questionDifficulty: track.difficulty,
          occurredAt,
        },
        {
          afterPersist: (connection) =>
            dependencies.repository.recordShadowingProgress(connection, {
              userId: input.userId,
              knowledgeItemId: track.knowledgeItemId,
              status,
              occurredAt,
            }),
        },
      );

      return {
        status,
        answer,
        progress: await readProgress(input.userId, track.knowledgeItemId),
      };
    },
  };
}

function requireTrack(
  trackById: Map<string, ListeningTrack>,
  knowledgeItemId: string,
): ListeningTrack {
  const track = trackById.get(knowledgeItemId);
  if (!track) throw new Error("听力材料不存在。");
  return track;
}

function requireEventType(value: unknown): ListeningEventType {
  if (typeof value !== "string" || !validEvents.has(value as ListeningEventType)) {
    throw new Error("听力事件无效。");
  }
  return value as ListeningEventType;
}

function requireShadowingStatus(
  value: unknown,
): Exclude<ShadowingStatus, "unseen"> {
  if (value !== "steady" && value !== "needs_practice") {
    throw new Error("跟读自评无效。");
  }
  return value;
}

function requireSubmittedText(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("请输入听到的日文。");
  }
  const submitted = value.trim();
  if (submitted.length > 2_000) throw new Error("听写内容不能超过 2000 个字符。");
  return submitted;
}

function requireIdempotencyKey(value: string): string {
  if (!value || value.length > 191) throw new Error("幂等键无效。");
  return value;
}

function requireResponseTime(value: unknown): number {
  const milliseconds = Number(value);
  if (
    !Number.isFinite(milliseconds) ||
    milliseconds < 0 ||
    milliseconds > 3_600_000
  ) {
    throw new Error("作答用时无效。");
  }
  return Math.round(milliseconds);
}

function emptyProgress(
  userId: string,
  knowledgeItemId: string,
): ListeningProgressRecord {
  return {
    userId,
    knowledgeItemId,
    playCount: 0,
    slowPlayCount: 0,
    transcriptRevealCount: 0,
    dictationAttemptCount: 0,
    dictationBestScore: 0,
    shadowingAttemptCount: 0,
    shadowingStatus: "unseen",
    completedSessionCount: 0,
    loopStatus: "not_started",
    loopStage: "initial",
    loopPhase: "blind_listening",
    currentSentenceIndex: 0,
    difficultyRating: null,
    loopCycle: 1,
    loopStageStartedAt: null,
    nextLoopReviewAt: null,
    loopCompletedAt: null,
    lastPracticedAt: null,
    updatedAt: "1970-01-01T00:00:00.000Z",
  };
}
