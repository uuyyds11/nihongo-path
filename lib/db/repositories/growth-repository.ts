import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  GrowthAnswerEventEvidence,
  GrowthListeningEvidence,
  GrowthOutputEvidence,
  GrowthPronunciationEvidence,
  GrowthReadingEvidence,
} from "@/lib/growth/types";

export async function listCompletedStudyDatesSince(
  connection: PoolConnection,
  userId: string,
  sinceDate: string,
): Promise<string[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT \`date\` AS studyDate
     FROM study_sessions
     WHERE userId = ? AND status = 'completed' AND \`date\` >= ?
     ORDER BY \`date\` ASC`,
    [userId, sinceDate],
  );
  return rows.map((row) => String(row.studyDate));
}

export async function countDueReviews(
  connection: PoolConnection,
  userId: string,
  now: string,
): Promise<number> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT knowledgeItemId) AS dueCount
     FROM memory_states
     WHERE userId = ? AND dueAt <= ?`,
    [userId, new Date(now)],
  );
  return Number(rows[0]?.dueCount ?? 0);
}

export async function listAnswerEventsSince(
  connection: PoolConnection,
  userId: string,
  since: string,
): Promise<GrowthAnswerEventEvidence[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT occurredAt, isCorrect
     FROM answer_events
     WHERE userId = ? AND occurredAt >= ?
     ORDER BY occurredAt ASC`,
    [userId, new Date(since)],
  );
  return rows.map((row) => ({
    occurredAt: toIso(row.occurredAt),
    isCorrect: row.isCorrect === 1 || row.isCorrect === true || row.isCorrect === "1",
  }));
}

export async function listGrowthListeningProgress(
  connection: PoolConnection,
  userId: string,
): Promise<GrowthListeningEvidence[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT knowledgeItemId, playCount, slowPlayCount, dictationAttemptCount,
            dictationBestScore, shadowingAttemptCount, shadowingStatus,
            lastPracticedAt
     FROM listening_progress
     WHERE userId = ?
     ORDER BY updatedAt DESC`,
    [userId],
  );
  return rows.map((row) => ({
    knowledgeItemId: String(row.knowledgeItemId),
    playCount: Number(row.playCount),
    slowPlayCount: Number(row.slowPlayCount),
    dictationAttemptCount: Number(row.dictationAttemptCount),
    dictationBestScore: Number(row.dictationBestScore),
    shadowingAttemptCount: Number(row.shadowingAttemptCount),
    shadowingStatus: String(row.shadowingStatus),
    lastPracticedAt: row.lastPracticedAt == null ? null : toIso(row.lastPracticedAt),
  }));
}

export async function listGrowthOutputProgress(
  connection: PoolConnection,
  userId: string,
): Promise<GrowthOutputEvidence[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT taskId, level, taskType, practiceCount, completionCount,
            lastSelfRating, status, lastPracticedAt
     FROM output_progress
     WHERE userId = ?
     ORDER BY updatedAt DESC`,
    [userId],
  );
  return rows.map((row) => ({
    taskId: String(row.taskId),
    level: String(row.level),
    taskType: String(row.taskType),
    practiceCount: Number(row.practiceCount),
    completionCount: Number(row.completionCount),
    lastSelfRating: row.lastSelfRating == null ? null : String(row.lastSelfRating),
    status: String(row.status),
    lastPracticedAt: row.lastPracticedAt == null ? null : toIso(row.lastPracticedAt),
  }));
}

export async function getGrowthReadingEvidence(
  connection: PoolConnection,
  userId: string,
  since: string,
): Promise<GrowthReadingEvidence> {
  const [[documentRow], [savedRow], [recentRow], [lastRow]] = await Promise.all([
    connection.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS totalCount FROM reading_documents WHERE userId = ?",
      [userId],
    ),
    connection.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS totalCount FROM reader_saved_items WHERE userId = ?",
      [userId],
    ),
    connection.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS totalCount FROM reader_saved_items WHERE userId = ? AND createdAt >= ?",
      [userId, new Date(since)],
    ),
    connection.execute<RowDataPacket[]>(
      `SELECT MAX(touchedAt) AS lastReadAt
       FROM (
         SELECT updatedAt AS touchedAt FROM reading_documents WHERE userId = ?
         UNION ALL
         SELECT createdAt AS touchedAt FROM reader_saved_items WHERE userId = ?
       ) reading_touch`,
      [userId, userId],
    ),
  ]);

  return {
    documentCount: Number(documentRow[0]?.totalCount ?? 0),
    savedItemCount: Number(savedRow[0]?.totalCount ?? 0),
    recentSavedItemCount: Number(recentRow[0]?.totalCount ?? 0),
    lastReadAt: lastRow[0]?.lastReadAt == null ? null : toIso(lastRow[0].lastReadAt),
  };
}

export async function getGrowthPronunciationEvidence(
  connection: PoolConnection,
  userId: string,
): Promise<GrowthPronunciationEvidence> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS practicedCount,
            SUM(CASE WHEN status = 'needs_practice' THEN 1 ELSE 0 END) AS needsPracticeCount,
            MAX(lastPracticedAt) AS lastPracticedAt
     FROM pronunciation_progress
     WHERE userId = ?`,
    [userId],
  );
  const row = rows[0];
  return {
    practicedCount: Number(row?.practicedCount ?? 0),
    needsPracticeCount: Number(row?.needsPracticeCount ?? 0),
    lastPracticedAt: row?.lastPracticedAt == null ? null : toIso(row.lastPracticedAt),
  };
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const normalized = String(value).replace(" ", "T");
  return new Date(
    /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)
      ? normalized
      : `${normalized}Z`,
  ).toISOString();
}
