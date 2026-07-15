import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import {
  decodeListeningLessonStageState,
  type ListeningLessonProgress,
} from "@/lib/learning/listening-lesson";

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const normalized = String(value).replace(" ", "T");
  return new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`).toISOString();
}

export function mapListeningLessonProgressRow(row: unknown): ListeningLessonProgress {
  const value = row as Record<string, unknown>;
  return {
    userId: String(value.userId),
    knowledgeItemId: String(value.knowledgeItemId),
    currentStage: value.currentStage as ListeningLessonProgress["currentStage"],
    currentPhraseIndex: Number(value.currentPhraseIndex),
    stageState: decodeListeningLessonStageState(value.stageStateJson),
    startedAt: toIso(value.startedAt),
    updatedAt: toIso(value.updatedAt),
    completedAt: value.completedAt == null ? null : toIso(value.completedAt),
  };
}

export async function getListeningLessonProgress(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string,
): Promise<ListeningLessonProgress | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, knowledgeItemId, currentStage, currentPhraseIndex, stageStateJson,
            startedAt, updatedAt, completedAt
     FROM listening_lesson_progress
     WHERE userId = ? AND knowledgeItemId = ?
     LIMIT 1
     FOR UPDATE`,
    [userId, knowledgeItemId],
  );
  return rows[0] ? mapListeningLessonProgressRow(rows[0]) : undefined;
}

export async function upsertListeningLessonProgress(
  connection: PoolConnection,
  progress: ListeningLessonProgress,
): Promise<void> {
  await connection.execute(
    `INSERT INTO listening_lesson_progress
      (userId, knowledgeItemId, currentStage, currentPhraseIndex, stageStateJson,
       startedAt, updatedAt, completedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       currentStage = VALUES(currentStage),
       currentPhraseIndex = VALUES(currentPhraseIndex),
       stageStateJson = VALUES(stageStateJson),
       updatedAt = VALUES(updatedAt),
       completedAt = VALUES(completedAt)`,
    [
      progress.userId,
      progress.knowledgeItemId,
      progress.currentStage,
      progress.currentPhraseIndex,
      JSON.stringify(progress.stageState),
      new Date(progress.startedAt),
      new Date(progress.updatedAt),
      progress.completedAt ? new Date(progress.completedAt) : null,
    ],
  );
}
