import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  KanaModeProgressRecord,
  KanaPracticeDirection,
  KanaPracticeMode,
  KanaTrainingMode,
  MistakeRecord,
  ProgressRecord,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

function nullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function mapProgressRecordRow(row: unknown): ProgressRecord {
  const record = row as Record<string, unknown>;
  return {
    userId: String(record.userId),
    itemType: record.itemType as ProgressRecord["itemType"],
    itemId: String(record.itemId),
    status: record.status as ProgressRecord["status"],
    correctCount: Number(record.correctCount),
    wrongCount: Number(record.wrongCount),
    lastReviewedAt: nullableString(record.lastReviewedAt),
    nextReviewAt: nullableString(record.nextReviewAt),
  };
}

function mapKanaModeProgressRecordRow(row: unknown): KanaModeProgressRecord {
  const record = row as Record<string, unknown>;
  return {
    id: String(record.id),
    userId: String(record.userId),
    itemId: String(record.itemId),
    mode: record.mode as KanaPracticeMode,
    status: record.status as KanaModeProgressRecord["status"],
    srsLevel: Number(record.srsLevel),
    correctCount: Number(record.correctCount),
    wrongCount: Number(record.wrongCount),
    streak: Number(record.streak),
    lastPracticedAt: nullableString(record.lastPracticedAt),
    nextReviewAt: nullableString(record.nextReviewAt),
  };
}

function mapMistakeRecordRow(row: unknown): MistakeRecord {
  const record = row as Record<string, unknown>;
  return {
    id: String(record.id),
    userId: String(record.userId),
    itemId: String(record.itemId),
    mode: record.mode as KanaTrainingMode,
    direction: record.direction as MistakeRecord["direction"],
    wrongCount: Number(record.wrongCount),
    lastWrongAt: nullableString(record.lastWrongAt),
    lastCorrectAt: nullableString(record.lastCorrectAt),
    active: record.active === true ? 1 : Number(record.active),
  };
}

function mapPronunciationProgressRecordRow(row: unknown): PronunciationProgressRecord {
  const record = row as Record<string, unknown>;
  return {
    id: String(record.id),
    userId: String(record.userId),
    itemId: String(record.itemId),
    status: record.status as PronunciationProgressRecord["status"],
    practiceCount: Number(record.practiceCount),
    lastPracticedAt: String(record.lastPracticedAt),
    lastSelfRating: record.lastSelfRating as PronunciationProgressRecord["lastSelfRating"],
  };
}

export async function getLegacyProgressRecord(
  connection: PoolConnection,
  userId: string,
  itemType: ProgressRecord["itemType"],
  itemId: string
): Promise<ProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT * FROM progress_records WHERE userId = ? AND itemType = ? AND itemId = ?",
    [userId, itemType, itemId]
  );

  return rows[0] === undefined ? undefined : mapProgressRecordRow(rows[0]);
}

export async function upsertLegacyProgressRecord(
  connection: PoolConnection,
  record: ProgressRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO progress_records (id, userId, itemType, itemId, status, correctCount, wrongCount, lastReviewedAt, nextReviewAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      status = VALUES(status),
      correctCount = VALUES(correctCount),
      wrongCount = VALUES(wrongCount),
      lastReviewedAt = VALUES(lastReviewedAt),
      nextReviewAt = VALUES(nextReviewAt)`,
    [
      `${record.userId}-${record.itemType}-${record.itemId}`,
      record.userId,
      record.itemType,
      record.itemId,
      record.status,
      record.correctCount,
      record.wrongCount,
      record.lastReviewedAt,
      record.nextReviewAt,
    ]
  );
}

export async function getLegacyKanaModeProgress(
  connection: PoolConnection,
  userId: string,
  itemId: string,
  mode: KanaPracticeMode
): Promise<KanaModeProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT * FROM kana_mode_progress WHERE userId = ? AND itemId = ? AND mode = ?",
    [userId, itemId, mode]
  );

  return rows[0] === undefined ? undefined : mapKanaModeProgressRecordRow(rows[0]);
}

export async function upsertLegacyKanaModeProgress(
  connection: PoolConnection,
  record: KanaModeProgressRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO kana_mode_progress (id, userId, itemId, mode, status, srsLevel, correctCount, wrongCount, streak, lastPracticedAt, nextReviewAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      status = VALUES(status),
      srsLevel = VALUES(srsLevel),
      correctCount = VALUES(correctCount),
      wrongCount = VALUES(wrongCount),
      streak = VALUES(streak),
      lastPracticedAt = VALUES(lastPracticedAt),
      nextReviewAt = VALUES(nextReviewAt)`,
    [
      record.id,
      record.userId,
      record.itemId,
      record.mode,
      record.status,
      record.srsLevel,
      record.correctCount,
      record.wrongCount,
      record.streak,
      record.lastPracticedAt,
      record.nextReviewAt,
    ]
  );
}

export async function getLegacyMistakeRecord(
  connection: PoolConnection,
  userId: string,
  itemId: string,
  mode: KanaTrainingMode,
  direction: KanaPracticeDirection | "pronunciation_self_rating"
): Promise<MistakeRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT * FROM mistake_records WHERE userId = ? AND itemId = ? AND mode = ? AND direction = ?",
    [userId, itemId, mode, direction]
  );

  return rows[0] === undefined ? undefined : mapMistakeRecordRow(rows[0]);
}

export async function upsertLegacyMistakeRecord(
  connection: PoolConnection,
  record: MistakeRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO mistake_records (id, userId, itemId, mode, direction, wrongCount, lastWrongAt, lastCorrectAt, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      wrongCount = VALUES(wrongCount),
      lastWrongAt = VALUES(lastWrongAt),
      lastCorrectAt = VALUES(lastCorrectAt),
      active = VALUES(active)`,
    [
      record.id,
      record.userId,
      record.itemId,
      record.mode,
      record.direction,
      record.wrongCount,
      record.lastWrongAt,
      record.lastCorrectAt,
      record.active,
    ]
  );
}

export async function getLegacyPronunciationProgress(
  connection: PoolConnection,
  userId: string,
  itemId: string
): Promise<PronunciationProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT * FROM pronunciation_progress WHERE userId = ? AND itemId = ?",
    [userId, itemId]
  );

  return rows[0] === undefined ? undefined : mapPronunciationProgressRecordRow(rows[0]);
}

export async function upsertLegacyPronunciationProgress(
  connection: PoolConnection,
  record: PronunciationProgressRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO pronunciation_progress (id, userId, itemId, status, practiceCount, lastPracticedAt, lastSelfRating)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      status = VALUES(status),
      practiceCount = VALUES(practiceCount),
      lastPracticedAt = VALUES(lastPracticedAt),
      lastSelfRating = VALUES(lastSelfRating)`,
    [
      record.id,
      record.userId,
      record.itemId,
      record.status,
      record.practiceCount,
      record.lastPracticedAt,
      record.lastSelfRating,
    ]
  );
}
