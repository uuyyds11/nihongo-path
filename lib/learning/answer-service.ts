import type { PoolConnection } from "mysql2/promise";
import { randomUUID } from "crypto";
import {
  deriveReviewRating,
  evaluateAnswer,
} from "@/lib/learning/answer-evaluation";
import {
  createInitialMemoryState,
  estimateRetention,
  scheduleReview,
} from "@/lib/learning/fsrs-scheduler";
import { applyAnswerToMastery } from "@/lib/learning/mastery";
import { withTransaction } from "@/lib/db/transaction";
import {
  getAnswerEventByIdempotencyKey,
  getAnswerEventByIdempotencyKeyForUpdate,
  getMasteryState,
  getMemoryState,
  insertAnswerEvent,
  upsertMasteryState,
  upsertMemoryState,
} from "@/lib/db/repositories/learning-repository";
import type {
  AnswerEventRecord,
  StableAnswerResultSnapshot,
} from "@/lib/db/repositories/learning-repository";
import type {
  AnswerEvidence,
  MasteryStateRecord,
  QuestionType,
  ReviewRating,
  StoredMemoryState,
} from "@/lib/learning/core-types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface SubmitAnswerInput {
  idempotencyKey: string;
  userId: string;
  knowledgeItemId: string;
  questionTemplateId: string | null;
  questionType: QuestionType;
  phase: AnswerEvidence["phase"];
  evaluation:
    | { source: "server"; submittedAnswer: unknown; acceptedAnswers: unknown[] }
    | { source: "legacy_client"; isCorrect: boolean; submittedAnswer?: unknown };
  responseTimeMs: number;
  usedHint: boolean;
  uncertain: boolean;
  questionDifficulty: number;
  occurredAt: string;
}

export interface SubmitAnswerResult {
  eventId: string;
  duplicate: boolean;
  isCorrect: boolean;
  rating: ReviewRating;
  memory: StoredMemoryState;
  mastery: MasteryStateRecord;
}

type Connection = PoolConnection;

type AnswerRepository<C> = {
  getAnswerEventByIdempotencyKey(
    connection: C,
    key: string,
  ): Promise<AnswerEventRecord | undefined>;
  getAnswerEventByIdempotencyKeyForUpdate(
    connection: C,
    key: string,
  ): Promise<AnswerEventRecord | undefined>;
  insertAnswerEvent(connection: C, event: AnswerEventRecord): Promise<void>;
  getMemoryState(
    connection: C,
    userId: string,
    knowledgeItemId: string,
  ): Promise<StoredMemoryState | undefined>;
  upsertMemoryState(connection: C, state: StoredMemoryState): Promise<void>;
  getMasteryState(
    connection: C,
    userId: string,
    knowledgeItemId: string,
  ): Promise<MasteryStateRecord | undefined>;
  upsertMasteryState(connection: C, state: MasteryStateRecord): Promise<void>;
};

type SchedulerDependency = {
  createInitialMemoryState(
    userId: string,
    knowledgeItemId: string,
    now: Date,
  ): StoredMemoryState;
  scheduleReview(
    currentState: StoredMemoryState,
    rating: ReviewRating,
    now: Date,
  ): StoredMemoryState;
  estimateRetention(state: StoredMemoryState, now: Date): number;
};

type MasteryDependency = {
  applyAnswerToMastery(
    previousState: MasteryStateRecord,
    answerEvent: {
      questionType: QuestionType;
      phase: AnswerEvidence["phase"];
      isCorrect: boolean;
      occurredAt: string;
    },
    currentRetention: number,
  ): MasteryStateRecord;
};

type AnswerServiceDependencies<C> = {
  repository: AnswerRepository<C>;
  scheduler: SchedulerDependency;
  mastery: MasteryDependency;
  transaction(work: (connection: C) => Promise<SubmitAnswerResult>): Promise<SubmitAnswerResult>;
  createId: () => string;
};

type SubmitAnswerOptions<C> = {
  afterPersist?: (connection: C, result: SubmitAnswerResult) => Promise<void>;
};

type EvaluationOutcome = {
  isCorrect: boolean;
  evidence: AnswerEvidence;
  answer: Record<string, unknown>;
};

const productionRepository: AnswerRepository<Connection> = {
  getAnswerEventByIdempotencyKey,
  getAnswerEventByIdempotencyKeyForUpdate,
  insertAnswerEvent,
  getMemoryState,
  upsertMemoryState,
  getMasteryState,
  upsertMasteryState,
};

const productionScheduler: SchedulerDependency = {
  createInitialMemoryState,
  scheduleReview,
  estimateRetention,
};

const productionMastery: MasteryDependency = {
  applyAnswerToMastery,
};

const productionService = createAnswerService({
  repository: productionRepository,
  scheduler: productionScheduler,
  mastery: productionMastery,
  transaction: withTransaction,
  createId: createAnswerEventId,
});

export function processAnswerInTransaction(
  connection: PoolConnection,
  input: SubmitAnswerInput,
): Promise<SubmitAnswerResult> {
  return productionService.processAnswerInTransaction(connection, input);
}

export function submitAnswer(
  input: SubmitAnswerInput,
  options: SubmitAnswerOptions<PoolConnection> = {},
): Promise<SubmitAnswerResult> {
  return productionService.submitAnswer(input, options);
}

export function createAnswerServiceForTests<C>(
  dependencies: AnswerServiceDependencies<C>,
): {
  processAnswerInTransaction(connection: C, input: SubmitAnswerInput): Promise<SubmitAnswerResult>;
  submitAnswer(input: SubmitAnswerInput, options?: SubmitAnswerOptions<C>): Promise<SubmitAnswerResult>;
} {
  return createAnswerService(dependencies);
}

function createAnswerService<C>(dependencies: AnswerServiceDependencies<C>) {
  const processAnswerInTransactionForDeps = async (
    connection: C,
    input: SubmitAnswerInput,
  ): Promise<SubmitAnswerResult> => {
    const duplicate = await dependencies.repository.getAnswerEventByIdempotencyKey(
      connection,
      input.idempotencyKey,
    );

    if (duplicate) {
      return {
        ...duplicate.result,
        duplicate: true,
      };
    }

    const now = parseOccurredAt(input.occurredAt);
    const evaluation = evaluateSubmission(input);
    const rating = deriveReviewRating(evaluation.evidence);
    const priorMemory =
      (await dependencies.repository.getMemoryState(
        connection,
        input.userId,
        input.knowledgeItemId,
      )) ??
      dependencies.scheduler.createInitialMemoryState(
        input.userId,
        input.knowledgeItemId,
        now,
      );
    const nextMemory = scheduleMemorySafely(
      dependencies.scheduler,
      priorMemory,
      rating,
      now,
    );
    const priorMastery =
      (await dependencies.repository.getMasteryState(
        connection,
        input.userId,
        input.knowledgeItemId,
      )) ?? createInitialMasteryState(input.userId, input.knowledgeItemId);
    const retention = estimateRetentionSafely(dependencies.scheduler, nextMemory, priorMemory, now);
    const nextMastery = applyMasterySafely(
      dependencies.mastery,
      priorMastery,
      {
        questionType: input.questionType,
        phase: input.phase,
        isCorrect: evaluation.isCorrect,
        occurredAt: now.toISOString(),
      },
      retention,
    );
    const snapshot: StableAnswerResultSnapshot = {
      eventId: dependencies.createId(),
      isCorrect: evaluation.isCorrect,
      rating,
      memory: nextMemory,
      mastery: nextMastery,
    };
    const event: AnswerEventRecord = {
      id: snapshot.eventId,
      idempotencyKey: input.idempotencyKey,
      userId: input.userId,
      knowledgeItemId: input.knowledgeItemId,
      questionTemplateId: input.questionTemplateId,
      questionType: input.questionType,
      phase: input.phase,
      evaluationSource: evaluation.evidence.evaluationSource,
      isCorrect: evaluation.isCorrect,
      responseTimeMs: input.responseTimeMs,
      usedHint: input.usedHint,
      uncertain: input.uncertain,
      rating,
      answer: evaluation.answer,
      result: snapshot,
      occurredAt: now.toISOString(),
    };

    try {
      await dependencies.repository.insertAnswerEvent(connection, event);
    } catch (insertError) {
      if (!isIdempotencyDuplicateKeyConflict(insertError)) {
        throw insertError;
      }

      const racedDuplicate = await dependencies.repository.getAnswerEventByIdempotencyKeyForUpdate(
        connection,
        input.idempotencyKey,
      );

      if (!racedDuplicate) {
        throw insertError;
      }

      return {
        ...racedDuplicate.result,
        duplicate: true,
      };
    }

    await dependencies.repository.upsertMemoryState(connection, nextMemory);
    await dependencies.repository.upsertMasteryState(connection, nextMastery);

    return {
      ...snapshot,
      duplicate: false,
    };
  };

  return {
    processAnswerInTransaction: processAnswerInTransactionForDeps,
    submitAnswer(input: SubmitAnswerInput, options: SubmitAnswerOptions<C> = {}) {
      return dependencies.transaction(async (connection) => {
        const result = await processAnswerInTransactionForDeps(connection, input);

        if (!result.duplicate && options.afterPersist) {
          await options.afterPersist(connection, result);
        }

        return result;
      });
    },
  };
}

function evaluateSubmission(input: SubmitAnswerInput): EvaluationOutcome {
  if (input.evaluation.source === "server") {
    const evaluated = evaluateAnswer(
      { accepted: input.evaluation.acceptedAnswers },
      input.evaluation.submittedAnswer,
    );
    const evidence = createAnswerEvidence(input, "server", evaluated.isCorrect);

    return {
      isCorrect: evaluated.isCorrect,
      evidence,
      answer: {
        source: "server",
        submittedAnswer: input.evaluation.submittedAnswer,
        normalizedAnswer: evaluated.normalizedAnswer,
        acceptedAnswers: input.evaluation.acceptedAnswers,
      },
    };
  }

  const evidence = createAnswerEvidence(input, "legacy_client", input.evaluation.isCorrect);
  const answer: Record<string, unknown> = {
    source: "legacy_client",
  };

  if ("submittedAnswer" in input.evaluation) {
    answer.submittedAnswer = input.evaluation.submittedAnswer;
  }

  return {
    isCorrect: input.evaluation.isCorrect,
    evidence,
    answer,
  };
}

function createAnswerEvidence(
  input: SubmitAnswerInput,
  evaluationSource: AnswerEvidence["evaluationSource"],
  isCorrect: boolean,
): AnswerEvidence {
  return {
    isCorrect,
    evaluationSource,
    responseTimeMs: input.responseTimeMs,
    usedHint: input.usedHint,
    uncertain: input.uncertain,
    questionDifficulty: input.questionDifficulty,
    phase: input.phase,
  };
}

function scheduleMemorySafely(
  scheduler: SchedulerDependency,
  priorMemory: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState {
  try {
    return scheduler.scheduleReview(priorMemory, rating, now);
  } catch {
    return fallbackMemoryState(priorMemory, rating, now);
  }
}

function estimateRetentionSafely(
  scheduler: SchedulerDependency,
  nextMemory: StoredMemoryState,
  priorMemory: StoredMemoryState,
  now: Date,
): number {
  try {
    return clampRatio(scheduler.estimateRetention(nextMemory, now));
  } catch {
    try {
      return clampRatio(scheduler.estimateRetention(priorMemory, now));
    } catch {
      return 0;
    }
  }
}

function applyMasterySafely(
  mastery: MasteryDependency,
  priorMastery: MasteryStateRecord,
  answerEvent: {
    questionType: QuestionType;
    phase: AnswerEvidence["phase"];
    isCorrect: boolean;
    occurredAt: string;
  },
  currentRetention: number,
): MasteryStateRecord {
  try {
    return mastery.applyAnswerToMastery(priorMastery, answerEvent, currentRetention);
  } catch {
    return fallbackMasteryState(priorMastery, answerEvent, currentRetention);
  }
}

function createInitialMasteryState(
  userId: string,
  knowledgeItemId: string,
): MasteryStateRecord {
  return {
    userId,
    knowledgeItemId,
    level: "not_started",
    score: 0,
    totalAttempts: 0,
    correctAttempts: 0,
    distinctQuestionTypes: 0,
    delayedCorrectReviews: 0,
    currentRetention: 0,
    lastAttemptAt: null,
  };
}

function fallbackMemoryState(
  priorMemory: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState {
  return {
    ...priorMemory,
    dueAt: new Date(now.getTime() + ONE_DAY_MS).toISOString(),
    elapsedDays: elapsedDaysSince(priorMemory.lastReviewAt, now),
    scheduledDays: 1,
    reps: priorMemory.reps + 1,
    lapses: priorMemory.lapses + (rating === "again" ? 1 : 0),
    learningState: fallbackLearningState(priorMemory.learningState, rating),
    lastReviewAt: now.toISOString(),
    lastRating: rating,
  };
}

function fallbackLearningState(
  currentState: StoredMemoryState["learningState"],
  rating: ReviewRating,
): StoredMemoryState["learningState"] {
  if (rating === "again") {
    return currentState === "review" ? "relearning" : "learning";
  }

  if (currentState === "new") {
    return rating === "easy" ? "review" : "learning";
  }

  if (currentState === "relearning") {
    return rating === "easy" || rating === "good" ? "review" : "relearning";
  }

  return currentState === "review" ? "review" : "learning";
}

function fallbackMasteryState(
  priorMastery: MasteryStateRecord,
  answerEvent: {
    phase: AnswerEvidence["phase"];
    isCorrect: boolean;
    occurredAt: string;
  },
  currentRetention: number,
): MasteryStateRecord {
  const totalAttempts = priorMastery.totalAttempts + 1;

  return {
    ...priorMastery,
    level: priorMastery.level === "not_started" ? "learning" : priorMastery.level,
    score: Math.min(priorMastery.score, conservativeScore(totalAttempts, priorMastery.correctAttempts)),
    totalAttempts,
    correctAttempts: priorMastery.correctAttempts + (answerEvent.isCorrect ? 1 : 0),
    distinctQuestionTypes:
      answerEvent.isCorrect && answerEvent.phase !== "migration"
        ? Math.min(2, Math.max(0, priorMastery.distinctQuestionTypes) + 1)
        : Math.min(2, Math.max(0, priorMastery.distinctQuestionTypes)),
    delayedCorrectReviews:
      priorMastery.delayedCorrectReviews +
      (answerEvent.isCorrect && answerEvent.phase === "review" ? 1 : 0),
    currentRetention: clampRatio(currentRetention),
    lastAttemptAt: answerEvent.occurredAt,
  };
}

function conservativeScore(totalAttempts: number, correctAttempts: number): number {
  if (totalAttempts <= 0) {
    return 0;
  }

  return clampRatio(correctAttempts / totalAttempts) * 0.25;
}

function elapsedDaysSince(lastReviewAt: string | null, now: Date): number {
  if (lastReviewAt === null) {
    return 0;
  }

  const lastReviewDate = new Date(lastReviewAt);

  if (!Number.isFinite(lastReviewDate.getTime())) {
    return 0;
  }

  return Math.max(0, Math.floor((now.getTime() - lastReviewDate.getTime()) / ONE_DAY_MS));
}

function parseOccurredAt(value: string): Date {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid occurredAt date");
  }

  return date;
}

function createAnswerEventId(): string {
  return `answer-${randomUUID()}`;
}

function isIdempotencyDuplicateKeyConflict(error: unknown): boolean {
  if (!isRecord(error)) {
    return false;
  }

  const hasDuplicateCode =
    error.errno === 1062 || error.code === "ER_DUP_ENTRY";

  if (!hasDuplicateCode) {
    return false;
  }

  const message = `${stringValue(error.message)} ${stringValue(error.sqlMessage)}`.toLowerCase();

  if (message.trim() === "") {
    return true;
  }

  if (message.includes("idempotency")) {
    return true;
  }

  const keyMatch = message.match(/for key ['"`]?([^'"`\s]+)['"`]?/);

  return keyMatch === null;
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
