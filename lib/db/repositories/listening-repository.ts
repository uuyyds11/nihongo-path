import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  ListeningEventType,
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
    lastPracticedAt, updatedAt
    FROM listening_progress`;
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

