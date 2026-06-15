import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  PlacementAnswerRecord,
  PlacementAttemptRecord,
  PlacementResult,
  RouteConfirmationRecord,
  UserLearningPreference,
} from "@/lib/placement/types";

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const normalized = String(value).replace(" ", "T");
  return new Date(
    /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)
      ? normalized
      : `${normalized}Z`,
  ).toISOString();
}

function nullableIso(value: unknown): string | null {
  return value == null ? null : toIso(value);
}

function parseObject<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

function mapAttempt(row: RowDataPacket): PlacementAttemptRecord {
  return {
    id: String(row.id),
    userId: String(row.userId),
    status: row.status,
    recommendedLevel: row.recommendedLevel ?? null,
    recommendedTopicId: row.recommendedTopicId ?? null,
    result: row.resultJson == null ? null : parseObject<PlacementResult>(row.resultJson),
    startedAt: toIso(row.startedAt),
    completedAt: nullableIso(row.completedAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function mapAnswer(row: RowDataPacket): PlacementAnswerRecord {
  return {
    id: String(row.id),
    attemptId: String(row.attemptId),
    userId: String(row.userId),
    questionTemplateId: String(row.questionTemplateId),
    knowledgeItemId: String(row.knowledgeItemId),
    level: row.level,
    skill: row.skill,
    difficulty: Number(row.difficulty),
    isCorrect: Boolean(row.isCorrect),
    uncertain: Boolean(row.uncertain),
    responseTimeMs: Number(row.responseTimeMs),
    answer: parseObject<Record<string, unknown>>(row.answerJson),
    occurredAt: toIso(row.occurredAt),
    idempotencyKey: String(row.idempotencyKey),
  };
}

export async function getActivePlacementAttempt(
  connection: PoolConnection,
  userId: string,
): Promise<PlacementAttemptRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, userId, status, recommendedLevel, recommendedTopicId,
            resultJson, startedAt, completedAt, updatedAt
     FROM placement_attempts
     WHERE userId = ? AND status = 'active'
     LIMIT 1`,
    [userId],
  );
  return rows[0] ? mapAttempt(rows[0]) : undefined;
}

export async function getPlacementAttempt(
  connection: PoolConnection,
  attemptId: string,
  userId: string,
): Promise<PlacementAttemptRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, userId, status, recommendedLevel, recommendedTopicId,
            resultJson, startedAt, completedAt, updatedAt
     FROM placement_attempts WHERE id = ? AND userId = ? LIMIT 1`,
    [attemptId, userId],
  );
  return rows[0] ? mapAttempt(rows[0]) : undefined;
}

export async function insertPlacementAttempt(
  connection: PoolConnection,
  record: PlacementAttemptRecord,
): Promise<void> {
  await connection.execute(
    `INSERT INTO placement_attempts
      (id, userId, status, recommendedLevel, recommendedTopicId, resultJson,
       startedAt, completedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.userId,
      record.status,
      record.recommendedLevel,
      record.recommendedTopicId,
      record.result ? JSON.stringify(record.result) : null,
      new Date(record.startedAt),
      record.completedAt ? new Date(record.completedAt) : null,
      new Date(record.updatedAt),
    ],
  );
}

export async function updatePlacementAttempt(
  connection: PoolConnection,
  record: PlacementAttemptRecord,
): Promise<void> {
  await connection.execute(
    `UPDATE placement_attempts
     SET status = ?, recommendedLevel = ?, recommendedTopicId = ?,
         resultJson = ?, completedAt = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      record.status,
      record.recommendedLevel,
      record.recommendedTopicId,
      record.result ? JSON.stringify(record.result) : null,
      record.completedAt ? new Date(record.completedAt) : null,
      new Date(record.updatedAt),
      record.id,
      record.userId,
    ],
  );
}

export async function listPlacementAnswers(
  connection: PoolConnection,
  attemptId: string,
): Promise<PlacementAnswerRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, attemptId, userId, questionTemplateId, knowledgeItemId,
            level, skill, difficulty, isCorrect, uncertain, responseTimeMs,
            answerJson, occurredAt, idempotencyKey
     FROM placement_answers WHERE attemptId = ? ORDER BY occurredAt, id`,
    [attemptId],
  );
  return rows.map(mapAnswer);
}

export async function getPlacementAnswerByIdempotencyKey(
  connection: PoolConnection,
  idempotencyKey: string,
): Promise<PlacementAnswerRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, attemptId, userId, questionTemplateId, knowledgeItemId,
            level, skill, difficulty, isCorrect, uncertain, responseTimeMs,
            answerJson, occurredAt, idempotencyKey
     FROM placement_answers WHERE idempotencyKey = ? LIMIT 1`,
    [idempotencyKey],
  );
  return rows[0] ? mapAnswer(rows[0]) : undefined;
}

export async function insertPlacementAnswer(
  connection: PoolConnection,
  record: PlacementAnswerRecord,
): Promise<void> {
  await connection.execute(
    `INSERT INTO placement_answers
      (id, attemptId, userId, questionTemplateId, knowledgeItemId, level,
       skill, difficulty, isCorrect, uncertain, responseTimeMs, answerJson,
       occurredAt, idempotencyKey)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.attemptId,
      record.userId,
      record.questionTemplateId,
      record.knowledgeItemId,
      record.level,
      record.skill,
      record.difficulty,
      record.isCorrect,
      record.uncertain,
      record.responseTimeMs,
      JSON.stringify(record.answer),
      new Date(record.occurredAt),
      record.idempotencyKey,
    ],
  );
}

export async function getLearningPreference(
  connection: PoolConnection,
  userId: string,
): Promise<UserLearningPreference | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, startMode, currentLevel, currentTopicId,
            placementAttemptId, updatedAt
     FROM user_learning_preferences WHERE userId = ? LIMIT 1`,
    [userId],
  );
  const row = rows[0];
  return row
    ? {
        userId: String(row.userId),
        startMode: row.startMode,
        currentLevel: row.currentLevel,
        currentTopicId: row.currentTopicId ?? null,
        placementAttemptId: row.placementAttemptId ?? null,
        updatedAt: toIso(row.updatedAt),
      }
    : undefined;
}

export async function upsertLearningPreference(
  connection: PoolConnection,
  record: UserLearningPreference,
): Promise<void> {
  await connection.execute(
    `INSERT INTO user_learning_preferences
      (userId, startMode, currentLevel, currentTopicId, placementAttemptId, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       startMode = VALUES(startMode),
       currentLevel = VALUES(currentLevel),
       currentTopicId = VALUES(currentTopicId),
       placementAttemptId = VALUES(placementAttemptId),
       updatedAt = VALUES(updatedAt)`,
    [
      record.userId,
      record.startMode,
      record.currentLevel,
      record.currentTopicId,
      record.placementAttemptId,
      new Date(record.updatedAt),
    ],
  );
}

export async function listRouteConfirmations(
  connection: PoolConnection,
  userId: string,
): Promise<RouteConfirmationRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, scopeType, scopeId, status, source,
            sampledItemCount, failedItemCount, updatedAt
     FROM route_confirmations WHERE userId = ? ORDER BY updatedAt, scopeId`,
    [userId],
  );
  return rows.map((row) => ({
    userId: String(row.userId),
    scopeType: "topic",
    scopeId: String(row.scopeId),
    status: row.status,
    source: row.source,
    sampledItemCount: Number(row.sampledItemCount),
    failedItemCount: Number(row.failedItemCount),
    updatedAt: toIso(row.updatedAt),
  }));
}

export async function upsertRouteConfirmations(
  connection: PoolConnection,
  records: RouteConfirmationRecord[],
): Promise<void> {
  for (const record of records) {
    await connection.execute(
      `INSERT INTO route_confirmations
        (userId, scopeType, scopeId, status, source,
         sampledItemCount, failedItemCount, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         source = VALUES(source),
         sampledItemCount = VALUES(sampledItemCount),
         failedItemCount = VALUES(failedItemCount),
         updatedAt = VALUES(updatedAt)`,
      [
        record.userId,
        record.scopeType,
        record.scopeId,
        record.status,
        record.source,
        record.sampledItemCount,
        record.failedItemCount,
        new Date(record.updatedAt),
      ],
    );
  }
}

export async function replaceRouteConfirmations(
  connection: PoolConnection,
  userId: string,
  records: RouteConfirmationRecord[],
): Promise<void> {
  await connection.execute(
    "DELETE FROM route_confirmations WHERE userId = ?",
    [userId],
  );
  await upsertRouteConfirmations(connection, records);
}
