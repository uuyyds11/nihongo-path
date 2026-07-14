import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  ListeningDifficultyRating,
  ListeningEventType,
  ListeningLoopPhase,
  ListeningLoopStage,
  ListeningLoopStatus,
  ListeningProgressRecord,
  ShadowingStatus,
} from "@/lib/listening/types";

const eventColumns: Record<ListeningEventType, string> = {
  play: "playCount",
  slow_play: "slowPlayCount",
  reveal_transcript: "transcriptRevealCount",
  complete_session: "completedSessionCount",
};

export function mapListeningProgressRow(
  row: unknown,
): ListeningProgressRecord {
  const value = row as Record<string, unknown>;
  return {
    userId: String(value.userId),
    knowledgeItemId: String(value.knowledgeItemId),
    playCount: Number(value.playCount),
    slowPlayCount: Number(value.slowPlayCount),
    transcriptRevealCount: Number(value.transcriptRevealCount),
    dictationAttemptCount: Number(value.dictationAttemptCount),
    dictationBestScore: Number(value.dictationBestScore),
    shadowingAttemptCount: Number(value.shadowingAttemptCount),
    shadowingStatus: value.shadowingStatus as ShadowingStatus,
    completedSessionCount: Number(value.completedSessionCount),
    loopStatus: (value.loopStatus ?? "not_started") as ListeningLoopStatus,
    loopStage: (value.loopStage ?? "initial") as ListeningLoopStage,
    loopPhase: (value.loopPhase ?? "blind_listening") as ListeningLoopPhase,
    currentSentenceIndex: Number(value.currentSentenceIndex ?? 0),
    difficultyRating:
      value.difficultyRating == null
        ? null
        : (value.difficultyRating as ListeningDifficultyRating),
    loopCycle: Number(value.loopCycle ?? 1),
    loopStageStartedAt: toNullableIso(value.loopStageStartedAt),
    nextLoopReviewAt: toNullableIso(value.nextLoopReviewAt),
    loopCompletedAt: toNullableIso(value.loopCompletedAt),
    lastPracticedAt:
      value.lastPracticedAt == null ? null : toIso(value.lastPracticedAt),
    updatedAt: toIso(value.updatedAt),
  };
}

export async function listListeningProgress(
  connection: PoolConnection,
  userId: string,
): Promise<ListeningProgressRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? ORDER BY updatedAt DESC`,
    [userId],
  );
  return rows.map(mapListeningProgressRow);
}

export async function getListeningProgress(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string,
): Promise<ListeningProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? AND knowledgeItemId = ? LIMIT 1`,
    [userId, knowledgeItemId],
  );
  return rows[0] ? mapListeningProgressRow(rows[0]) : undefined;
}

export async function getListeningProgressForUpdate(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string,
): Promise<ListeningProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? AND knowledgeItemId = ? LIMIT 1 FOR UPDATE`,
    [userId, knowledgeItemId],
  );
  return rows[0] ? mapListeningProgressRow(rows[0]) : undefined;
}

export async function ensureListeningProgress(
  connection: PoolConnection,
  input: { userId: string; knowledgeItemId: string; occurredAt: string },
): Promise<void> {
  await connection.execute(
    `INSERT INTO listening_progress (userId, knowledgeItemId, updatedAt)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE updatedAt = updatedAt`,
    [input.userId, input.knowledgeItemId, new Date(input.occurredAt)],
  );
}

export async function claimListeningLoopEvent(
  connection: PoolConnection,
  input: {
    idempotencyKey: string;
    userId: string;
    knowledgeItemId: string;
    action: string;
    occurredAt: string;
  },
): Promise<boolean> {
  try {
    await connection.execute(
      `INSERT INTO listening_loop_event_keys
        (idempotencyKey, userId, knowledgeItemId, action, occurredAt)
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.idempotencyKey,
        input.userId,
        input.knowledgeItemId,
        input.action,
        new Date(input.occurredAt),
      ],
    );
    return true;
  } catch (error) {
    if (isDuplicateKey(error)) return false;
    throw error;
  }
}

export async function saveListeningLoopProgress(
  connection: PoolConnection,
  progress: ListeningProgressRecord,
): Promise<void> {
  await connection.execute(
    `UPDATE listening_progress SET
       loopStatus = ?, loopStage = ?, loopPhase = ?,
       currentSentenceIndex = ?, difficultyRating = ?, loopCycle = ?,
       loopStageStartedAt = ?, nextLoopReviewAt = ?, loopCompletedAt = ?,
       completedSessionCount = ?, lastPracticedAt = ?, updatedAt = ?
     WHERE userId = ? AND knowledgeItemId = ?`,
    [
      progress.loopStatus,
      progress.loopStage,
      progress.loopPhase,
      progress.currentSentenceIndex,
      progress.difficultyRating,
      progress.loopCycle,
      toDateOrNull(progress.loopStageStartedAt),
      toDateOrNull(progress.nextLoopReviewAt),
      toDateOrNull(progress.loopCompletedAt),
      progress.completedSessionCount,
      toDateOrNull(progress.lastPracticedAt),
      new Date(progress.updatedAt),
      progress.userId,
      progress.knowledgeItemId,
    ],
  );
}

export async function insertListeningLoopStageCompletion(
  connection: PoolConnection,
  input: {
    userId: string;
    knowledgeItemId: string;
    loopCycle: number;
    loopStage: ListeningLoopStage;
    completedAt: string;
  },
): Promise<void> {
  await connection.execute(
    `INSERT INTO listening_loop_stage_completions
      (userId, knowledgeItemId, loopCycle, loopStage, completedAt)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE completedAt = completedAt`,
    [
      input.userId,
      input.knowledgeItemId,
      input.loopCycle,
      input.loopStage,
      new Date(input.completedAt),
    ],
  );
}

export async function listPriorityListeningProgress(
  connection: PoolConnection,
  userId: string,
  now: string,
): Promise<ListeningProgressRecord | undefined> {
  // 先恢复最近操作的进行中材料；没有进行中材料时，再取最早到期的一条。
  // LIMIT 1 保证今日学习只有一个明确的下一步，不把选择负担交还给用户。
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? AND (
       loopStatus = 'in_progress'
       OR (loopStatus = 'scheduled' AND nextLoopReviewAt <= ?)
     )
     ORDER BY
       CASE WHEN loopStatus = 'in_progress' THEN 0 ELSE 1 END ASC,
       CASE WHEN loopStatus = 'in_progress' THEN updatedAt END DESC,
       nextLoopReviewAt ASC
     LIMIT 1`,
    [userId, new Date(now)],
  );
  return rows[0] ? mapListeningProgressRow(rows[0]) : undefined;
}

export async function claimListeningEvent(
  connection: PoolConnection,
  input: {
    idempotencyKey: string;
    userId: string;
    knowledgeItemId: string;
    eventType: ListeningEventType;
    occurredAt: string;
  },
): Promise<boolean> {
  try {
    await connection.execute(
      `INSERT INTO listening_event_keys
        (idempotencyKey, userId, knowledgeItemId, eventType, occurredAt)
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.idempotencyKey,
        input.userId,
        input.knowledgeItemId,
        input.eventType,
        new Date(input.occurredAt),
      ],
    );
    return true;
  } catch (error) {
    if (isDuplicateKey(error)) return false;
    throw error;
  }
}

export async function recordListeningEvent(
  connection: PoolConnection,
  input: {
    userId: string;
    knowledgeItemId: string;
    eventType: ListeningEventType;
    occurredAt: string;
  },
): Promise<void> {
  const column = eventColumns[input.eventType];
  const occurredAt = new Date(input.occurredAt);
  await connection.execute(
    `INSERT INTO listening_progress
      (userId, knowledgeItemId, ${column}, lastPracticedAt, updatedAt)
     VALUES (?, ?, 1, ?, ?)
     ON DUPLICATE KEY UPDATE
       ${column} = ${column} + 1,
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [input.userId, input.knowledgeItemId, occurredAt, occurredAt],
  );
}

export async function recordDictationProgress(
  connection: PoolConnection,
  input: {
    userId: string;
    knowledgeItemId: string;
    score: number;
    occurredAt: string;
  },
): Promise<void> {
  const occurredAt = new Date(input.occurredAt);
  await connection.execute(
    `INSERT INTO listening_progress
      (userId, knowledgeItemId, dictationAttemptCount, dictationBestScore,
       lastPracticedAt, updatedAt)
     VALUES (?, ?, 1, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       dictationAttemptCount = dictationAttemptCount + 1,
       dictationBestScore = GREATEST(dictationBestScore, VALUES(dictationBestScore)),
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [
      input.userId,
      input.knowledgeItemId,
      input.score,
      occurredAt,
      occurredAt,
    ],
  );
}

export async function recordShadowingProgress(
  connection: PoolConnection,
  input: {
    userId: string;
    knowledgeItemId: string;
    status: Exclude<ShadowingStatus, "unseen">;
    occurredAt: string;
  },
): Promise<void> {
  const occurredAt = new Date(input.occurredAt);
  await connection.execute(
    `INSERT INTO listening_progress
      (userId, knowledgeItemId, shadowingAttemptCount, shadowingStatus,
       lastPracticedAt, updatedAt)
     VALUES (?, ?, 1, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       shadowingAttemptCount = shadowingAttemptCount + 1,
       shadowingStatus = VALUES(shadowingStatus),
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [
      input.userId,
      input.knowledgeItemId,
      input.status,
      occurredAt,
      occurredAt,
    ],
  );
}

function selectProgressSql(): string {
  return `SELECT userId, knowledgeItemId, playCount, slowPlayCount,
    transcriptRevealCount, dictationAttemptCount, dictationBestScore,
    shadowingAttemptCount, shadowingStatus, completedSessionCount,
    loopStatus, loopStage, loopPhase, currentSentenceIndex,
    difficultyRating, loopCycle, loopStageStartedAt, nextLoopReviewAt,
    loopCompletedAt,
    lastPracticedAt, updatedAt
    FROM listening_progress`;
}

function toNullableIso(value: unknown): string | null {
  return value == null ? null : toIso(value);
}

function toDateOrNull(value: string | null): Date | null {
  return value ? new Date(value) : null;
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

function isDuplicateKey(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const value = error as { errno?: unknown; code?: unknown };
  return value.errno === 1062 || value.code === "ER_DUP_ENTRY";
}
