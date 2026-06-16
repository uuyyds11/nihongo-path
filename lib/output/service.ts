import {
  claimOutputEvent,
  getOutputProgress,
  listOutputProgress,
  recordOutputEvent,
  recordOutputSelfRating,
  recordOutputSubmission,
} from "@/lib/db/repositories/output-repository";
import { withTransaction } from "@/lib/db/transaction";
import {
  submitAnswer,
  type SubmitAnswerInput,
  type SubmitAnswerResult,
} from "@/lib/learning/answer-service";
import { getOutputTask, outputCatalog } from "@/lib/output/catalog";
import { evaluateOutputSubmission } from "@/lib/output/evaluation";
import type {
  OutputEventType,
  OutputProgressRecord,
  OutputSelfRating,
  OutputTask,
  OutputTaskSummary,
  OutputTaskStatus,
  OutputWorkspaceData,
} from "@/lib/output/types";

const localUserId = "local-user";
const validEvents = new Set<OutputEventType>([
  "reveal_hint",
  "reveal_sample",
  "complete_session",
]);

const productionRepository = {
  claimOutputEvent,
  getOutputProgress,
  listOutputProgress,
  recordOutputEvent,
  recordOutputSelfRating,
  recordOutputSubmission,
};

const productionService = createOutputService({
  repository: productionRepository,
  transaction: withTransaction,
  submitAnswer,
  catalog: outputCatalog,
  evaluateSubmission: evaluateOutputSubmission,
  now: () => new Date(),
});

export function getOutputLibrary(
  userId = localUserId,
): Promise<OutputTaskSummary[]> {
  return productionService.getLibrary({ userId });
}

export function getOutputWorkspace(
  taskId: string,
  userId = localUserId,
): Promise<OutputWorkspaceData | undefined> {
  return productionService.getWorkspace({ taskId, userId });
}

export function trackOutputEvent(input: {
  taskId: string;
  eventType: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.recordEvent({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

export function submitOutputPractice(input: {
  taskId: string;
  submitted: unknown;
  responseTimeMs: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.submitPractice({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

export function submitOutputSelfRating(input: {
  taskId: string;
  rating: unknown;
  responseTimeMs: unknown;
  idempotencyKey: string;
  userId?: string;
}) {
  return productionService.submitSelfRating({
    ...input,
    userId: input.userId ?? localUserId,
  });
}

type Repository<C> = {
  claimOutputEvent(
    connection: C,
    input: Parameters<typeof claimOutputEvent>[1],
  ): Promise<boolean>;
  getOutputProgress(
    connection: C,
    userId: string,
    taskId: string,
  ): Promise<OutputProgressRecord | undefined>;
  listOutputProgress(
    connection: C,
    userId: string,
  ): Promise<OutputProgressRecord[]>;
  recordOutputEvent(
    connection: C,
    input: Parameters<typeof recordOutputEvent>[1],
  ): Promise<void>;
  recordOutputSubmission(
    connection: C,
    input: Parameters<typeof recordOutputSubmission>[1],
  ): Promise<void>;
  recordOutputSelfRating(
    connection: C,
    input: Parameters<typeof recordOutputSelfRating>[1],
  ): Promise<void>;
};

interface OutputServiceDependencies<C> {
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
  catalog: OutputTask[];
  evaluateSubmission: typeof evaluateOutputSubmission;
  now(): Date;
}

export function createOutputServiceForTests<C>(
  dependencies: OutputServiceDependencies<C>,
) {
  return createOutputService(dependencies);
}

function createOutputService<C>(dependencies: OutputServiceDependencies<C>) {
  const taskById = new Map(
    dependencies.catalog.map((task) => [task.id, task]),
  );

  const readProgress = (userId: string, task: OutputTask) =>
    dependencies.transaction(async (connection) =>
      (
        await dependencies.repository.getOutputProgress(connection, userId, task.id)
      ) ?? emptyProgress(userId, task),
    );

  return {
    getLibrary(input: { userId: string }) {
      return dependencies.transaction(async (connection) => {
        const records = await dependencies.repository.listOutputProgress(
          connection,
          input.userId,
        );
        const progressByTask = new Map(records.map((record) => [record.taskId, record]));
        return dependencies.catalog.map((task) => ({
          ...task,
          progress: progressByTask.get(task.id) ?? emptyProgress(input.userId, task),
        }));
      });
    },

    async getWorkspace(input: {
      taskId: string;
      userId: string;
    }): Promise<OutputWorkspaceData | undefined> {
      const task = taskById.get(input.taskId);
      if (!task) return undefined;
      const progress = await readProgress(input.userId, task);
      const index = dependencies.catalog.findIndex((item) => item.id === task.id);
      return {
        ...task,
        progress,
        nextTaskId: dependencies.catalog[index + 1]?.id ?? null,
      };
    },

    recordEvent(input: {
      userId: string;
      taskId: string;
      eventType: unknown;
      idempotencyKey: string;
    }) {
      const task = requireTask(taskById, input.taskId);
      const eventType = requireEventType(input.eventType);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const occurredAt = dependencies.now().toISOString();

      return dependencies.transaction(async (connection) => {
        const claimed = await dependencies.repository.claimOutputEvent(connection, {
          idempotencyKey,
          userId: input.userId,
          taskId: task.id,
          eventType,
          occurredAt,
        });
        if (claimed) {
          await dependencies.repository.recordOutputEvent(connection, {
            userId: input.userId,
            task,
            eventType,
            occurredAt,
          });
        }
        return {
          duplicate: !claimed,
          progress:
            (await dependencies.repository.getOutputProgress(connection, input.userId, task.id)) ??
            emptyProgress(input.userId, task),
        };
      });
    },

    async submitPractice(input: {
      userId: string;
      taskId: string;
      submitted: unknown;
      responseTimeMs: unknown;
      idempotencyKey: string;
    }) {
      const task = requireTask(taskById, input.taskId);
      const submitted = requireSubmittedText(input.submitted);
      const responseTimeMs = requireResponseTime(input.responseTimeMs);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const occurredAt = dependencies.now().toISOString();
      const evaluation = dependencies.evaluateSubmission(task, submitted);
      const status = evaluationToStatus(evaluation.rating);

      const answer = await dependencies.submitAnswer(
        {
          idempotencyKey,
          userId: input.userId,
          knowledgeItemId: task.relatedKnowledgeItemIds[0] ?? task.sourceId,
          questionTemplateId: `question-${task.sourceId}-typed_recall`,
          questionType: "typed_recall",
          phase: "free_practice",
          evaluation: {
            source: "legacy_client",
            isCorrect: evaluation.accepted,
            submittedAnswer: submitted,
          },
          responseTimeMs,
          usedHint: false,
          uncertain: !evaluation.accepted,
          questionDifficulty: task.difficulty,
          occurredAt,
        },
        {
          afterPersist: (connection) =>
            dependencies.repository.recordOutputSubmission(connection, {
              userId: input.userId,
              task,
              submitted,
              status,
              occurredAt,
            }),
        },
      );

      return {
        evaluation,
        answer,
        progress: await readProgress(input.userId, task),
      };
    },

    async submitSelfRating(input: {
      userId: string;
      taskId: string;
      rating: unknown;
      responseTimeMs: unknown;
      idempotencyKey: string;
    }) {
      const task = requireTask(taskById, input.taskId);
      const rating = requireSelfRating(input.rating);
      const responseTimeMs = requireResponseTime(input.responseTimeMs);
      const idempotencyKey = requireIdempotencyKey(input.idempotencyKey);
      const occurredAt = dependencies.now().toISOString();
      const status = selfRatingToStatus(rating);

      const answer = await dependencies.submitAnswer(
        {
          idempotencyKey,
          userId: input.userId,
          knowledgeItemId: task.relatedKnowledgeItemIds[0] ?? task.sourceId,
          questionTemplateId: null,
          questionType: "speaking_self_rating",
          phase: "free_practice",
          evaluation: {
            source: "legacy_client",
            isCorrect: rating === "steady",
            submittedAnswer: rating,
          },
          responseTimeMs,
          usedHint: false,
          uncertain: rating !== "steady",
          questionDifficulty: task.difficulty,
          occurredAt,
        },
        {
          afterPersist: (connection) =>
            dependencies.repository.recordOutputSelfRating(connection, {
              userId: input.userId,
              task,
              rating,
              status,
              occurredAt,
            }),
        },
      );

      return {
        rating,
        answer,
        progress: await readProgress(input.userId, task),
      };
    },
  };
}

function emptyProgress(userId: string, task: OutputTask): OutputProgressRecord {
  const now = new Date(0).toISOString();
  return {
    userId,
    taskId: task.id,
    level: task.level,
    taskType: task.taskType,
    sourceType: task.sourceType,
    sourceId: task.sourceId,
    practiceCount: 0,
    completionCount: 0,
    hintRevealCount: 0,
    sampleRevealCount: 0,
    lastSubmission: null,
    lastSelfRating: null,
    status: "new",
    lastPracticedAt: null,
    updatedAt: now,
  };
}

function requireTask(
  tasks: Map<string, OutputTask>,
  taskId: string,
): OutputTask {
  const task = tasks.get(taskId);
  if (!task) throw new Error("输出任务不存在。");
  return task;
}

function requireEventType(value: unknown): OutputEventType {
  if (typeof value === "string" && validEvents.has(value as OutputEventType)) {
    return value as OutputEventType;
  }
  throw new Error("输出事件类型无效。");
}

function requireIdempotencyKey(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  throw new Error("缺少幂等键。");
}

function requireSubmittedText(value: unknown): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new Error("输出内容不能为空。");
  if (text.length > 4_000) throw new Error("输出内容过长。");
  return text;
}

function requireResponseTime(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 600_000) {
    throw new Error("响应时间无效。");
  }
  return parsed;
}

function requireSelfRating(value: unknown): OutputSelfRating {
  if (value === "steady" || value === "almost" || value === "needs_practice") {
    return value;
  }
  throw new Error("输出自评无效。");
}

function evaluationToStatus(
  rating: "pass" | "almost" | "retry",
): OutputTaskStatus {
  if (rating === "pass") return "steady";
  if (rating === "almost") return "learning";
  return "needs_practice";
}

function selfRatingToStatus(rating: OutputSelfRating): OutputTaskStatus {
  if (rating === "steady") return "steady";
  if (rating === "almost") return "learning";
  return "needs_practice";
}
