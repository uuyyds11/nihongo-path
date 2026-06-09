import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  AnswerEvidence,
  EvaluationSource,
  MasteryStateRecord,
  QuestionType,
  ReviewRating,
  StoredMemoryState,
} from "@/lib/learning/core-types";

export interface StableAnswerResultSnapshot {
  eventId: string;
  isCorrect: boolean;
  rating: ReviewRating;
  memory: StoredMemoryState;
  mastery: MasteryStateRecord;
}

export interface AnswerEventRecord {
  id: string;
  idempotencyKey: string;
  userId: string;
  knowledgeItemId: string;
  questionTemplateId: string | null;
  questionType: QuestionType;
  phase: AnswerEvidence["phase"];
  evaluationSource: EvaluationSource;
  isCorrect: boolean;
  responseTimeMs: number;
  usedHint: boolean;
  uncertain: boolean;
  rating: ReviewRating;
  answer: Record<string, unknown>;
  result: StableAnswerResultSnapshot;
  occurredAt: string;
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    return JSON.parse(value) as Record<string, unknown>;
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error("Expected JSON object from repository row.");
}

function parseResultSnapshot(value: unknown): StableAnswerResultSnapshot {
  return parseJsonObject(value) as unknown as StableAnswerResultSnapshot;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function toTinyInt(value: boolean): 0 | 1 {
  return value ? 1 : 0;
}

function toNumber(value: unknown): number {
  return Number(value);
}

function toNullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function toDomainIso(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const normalized = trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
    const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
    return new Date(hasTimeZone ? normalized : `${normalized}Z`).toISOString();
  }
  throw new Error("Expected Date or DATETIME string from repository row.");
}

function toNullableDomainIso(value: unknown): string | null {
  return value === null || value === undefined ? null : toDomainIso(value);
}

function toDbDate(value: string): Date {
  return new Date(value);
}

function toNullableDbDate(value: string | null): Date | null {
  return value === null ? null : toDbDate(value);
}

export function mapStoredMemoryStateRow(row: unknown): StoredMemoryState {
  const state = row as Record<string, unknown>;
  return {
    userId: String(state.userId),
    knowledgeItemId: String(state.knowledgeItemId),
    dueAt: toDomainIso(state.dueAt),
    stability: toNumber(state.stability),
    difficulty: toNumber(state.difficulty),
    elapsedDays: toNumber(state.elapsedDays),
    scheduledDays: toNumber(state.scheduledDays),
    reps: toNumber(state.reps),
    lapses: toNumber(state.lapses),
    learningState: state.learningState as StoredMemoryState["learningState"],
    lastReviewAt: toNullableDomainIso(state.lastReviewAt),
    lastRating: toNullableString(state.lastRating) as StoredMemoryState["lastRating"],
  };
}

export function mapMasteryStateRow(row: unknown): MasteryStateRecord {
  const state = row as Record<string, unknown>;
  return {
    userId: String(state.userId),
    knowledgeItemId: String(state.knowledgeItemId),
    level: state.level as MasteryStateRecord["level"],
    score: toNumber(state.score),
    totalAttempts: toNumber(state.totalAttempts),
    correctAttempts: toNumber(state.correctAttempts),
    distinctQuestionTypes: toNumber(state.distinctQuestionTypes),
    delayedCorrectReviews: toNumber(state.delayedCorrectReviews),
    currentRetention: toNumber(state.currentRetention),
    lastAttemptAt: toNullableDomainIso(state.lastAttemptAt),
  };
}

export function mapAnswerEventRow(row: unknown): AnswerEventRecord {
  const event = row as Record<string, unknown>;
  return {
    id: String(event.id),
    idempotencyKey: String(event.idempotencyKey),
    userId: String(event.userId),
    knowledgeItemId: String(event.knowledgeItemId),
    questionTemplateId: toNullableString(event.questionTemplateId),
    questionType: event.questionType as QuestionType,
    phase: event.phase as AnswerEvidence["phase"],
    evaluationSource: event.evaluationSource as EvaluationSource,
    isCorrect: toBoolean(event.isCorrect),
    responseTimeMs: toNumber(event.responseTimeMs),
    usedHint: toBoolean(event.usedHint),
    uncertain: toBoolean(event.uncertain),
    rating: event.rating as ReviewRating,
    answer: parseJsonObject(event.answerJson),
    result: parseResultSnapshot(event.resultJson),
    occurredAt: toDomainIso(event.occurredAt),
  };
}

export async function getAnswerEventByIdempotencyKey(
  connection: PoolConnection,
  key: string
): Promise<AnswerEventRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, idempotencyKey, userId, knowledgeItemId, questionTemplateId,
            questionType, phase, evaluationSource, isCorrect, responseTimeMs,
            usedHint, uncertain, rating, answerJson, resultJson, occurredAt
     FROM answer_events
     WHERE idempotencyKey = ?
     LIMIT 1`,
    [key]
  );

  return rows[0] === undefined ? undefined : mapAnswerEventRow(rows[0]);
}

export async function getAnswerEventByIdempotencyKeyForUpdate(
  connection: PoolConnection,
  key: string
): Promise<AnswerEventRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, idempotencyKey, userId, knowledgeItemId, questionTemplateId,
            questionType, phase, evaluationSource, isCorrect, responseTimeMs,
            usedHint, uncertain, rating, answerJson, resultJson, occurredAt
     FROM answer_events
     WHERE idempotencyKey = ?
     LIMIT 1
     FOR UPDATE`,
    [key]
  );

  return rows[0] === undefined ? undefined : mapAnswerEventRow(rows[0]);
}

export async function insertAnswerEvent(
  connection: PoolConnection,
  event: AnswerEventRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO answer_events
      (id, idempotencyKey, userId, knowledgeItemId, questionTemplateId,
       questionType, phase, evaluationSource, isCorrect, responseTimeMs,
       usedHint, uncertain, rating, answerJson, resultJson, occurredAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.idempotencyKey,
      event.userId,
      event.knowledgeItemId,
      event.questionTemplateId,
      event.questionType,
      event.phase,
      event.evaluationSource,
      toTinyInt(event.isCorrect),
      event.responseTimeMs,
      toTinyInt(event.usedHint),
      toTinyInt(event.uncertain),
      event.rating,
      JSON.stringify(event.answer),
      JSON.stringify(event.result),
      toDbDate(event.occurredAt),
    ]
  );
}

export async function getMemoryState(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string
): Promise<StoredMemoryState | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, knowledgeItemId, dueAt, stability, difficulty, elapsedDays,
            scheduledDays, reps, lapses, learningState, lastReviewAt, lastRating
     FROM memory_states
     WHERE userId = ? AND knowledgeItemId = ?
     LIMIT 1`,
    [userId, knowledgeItemId]
  );

  return rows[0] === undefined ? undefined : mapStoredMemoryStateRow(rows[0]);
}

export async function upsertMemoryState(
  connection: PoolConnection,
  state: StoredMemoryState
): Promise<void> {
  await connection.execute(
    `INSERT INTO memory_states
      (userId, knowledgeItemId, dueAt, stability, difficulty, elapsedDays,
       scheduledDays, reps, lapses, learningState, lastReviewAt, lastRating, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       dueAt = VALUES(dueAt),
       stability = VALUES(stability),
       difficulty = VALUES(difficulty),
       elapsedDays = VALUES(elapsedDays),
       scheduledDays = VALUES(scheduledDays),
       reps = VALUES(reps),
       lapses = VALUES(lapses),
       learningState = VALUES(learningState),
       lastReviewAt = VALUES(lastReviewAt),
       lastRating = VALUES(lastRating),
       updatedAt = VALUES(updatedAt)`,
    [
      state.userId,
      state.knowledgeItemId,
      toDbDate(state.dueAt),
      state.stability,
      state.difficulty,
      state.elapsedDays,
      state.scheduledDays,
      state.reps,
      state.lapses,
      state.learningState,
      toNullableDbDate(state.lastReviewAt),
      state.lastRating,
      new Date(),
    ]
  );
}

export async function getMasteryState(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string
): Promise<MasteryStateRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, knowledgeItemId, level, score, totalAttempts, correctAttempts,
            distinctQuestionTypes, delayedCorrectReviews, currentRetention, lastAttemptAt
     FROM mastery_states
     WHERE userId = ? AND knowledgeItemId = ?
     LIMIT 1`,
    [userId, knowledgeItemId]
  );

  return rows[0] === undefined ? undefined : mapMasteryStateRow(rows[0]);
}

export async function upsertMasteryState(
  connection: PoolConnection,
  state: MasteryStateRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO mastery_states
      (userId, knowledgeItemId, level, score, totalAttempts, correctAttempts,
       distinctQuestionTypes, delayedCorrectReviews, currentRetention, lastAttemptAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       level = VALUES(level),
       score = VALUES(score),
       totalAttempts = VALUES(totalAttempts),
       correctAttempts = VALUES(correctAttempts),
       distinctQuestionTypes = VALUES(distinctQuestionTypes),
       delayedCorrectReviews = VALUES(delayedCorrectReviews),
       currentRetention = VALUES(currentRetention),
       lastAttemptAt = VALUES(lastAttemptAt),
       updatedAt = VALUES(updatedAt)`,
    [
      state.userId,
      state.knowledgeItemId,
      state.level,
      state.score,
      state.totalAttempts,
      state.correctAttempts,
      state.distinctQuestionTypes,
      state.delayedCorrectReviews,
      state.currentRetention,
      toNullableDbDate(state.lastAttemptAt),
      new Date(),
    ]
  );
}

export async function listAnswerEventsForItem(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string
): Promise<AnswerEventRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, idempotencyKey, userId, knowledgeItemId, questionTemplateId,
            questionType, phase, evaluationSource, isCorrect, responseTimeMs,
            usedHint, uncertain, rating, answerJson, resultJson, occurredAt
     FROM answer_events
     WHERE userId = ? AND knowledgeItemId = ?
     ORDER BY occurredAt ASC, id ASC`,
    [userId, knowledgeItemId]
  );

  return rows.map(mapAnswerEventRow);
}
