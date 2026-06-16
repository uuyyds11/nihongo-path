import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  OutputEventType,
  OutputProgressRecord,
  OutputSelfRating,
  OutputTask,
  OutputTaskStatus,
} from "@/lib/output/types";

const eventColumns: Record<Exclude<OutputEventType, "complete_session">, string> = {
  reveal_hint: "hintRevealCount",
  reveal_sample: "sampleRevealCount",
};

export function mapOutputProgressRow(row: unknown): OutputProgressRecord {
  const value = row as Record<string, unknown>;
  return {
    userId: String(value.userId),
    taskId: String(value.taskId),
    level: String(value.level) as OutputTask["level"],
    taskType: String(value.taskType) as OutputTask["taskType"],
    sourceType: String(value.sourceType) as OutputTask["sourceType"],
    sourceId: String(value.sourceId),
    practiceCount: Number(value.practiceCount),
    completionCount: Number(value.completionCount),
    hintRevealCount: Number(value.hintRevealCount),
    sampleRevealCount: Number(value.sampleRevealCount),
    lastSubmission:
      value.lastSubmission == null ? null : String(value.lastSubmission),
    lastSelfRating:
      value.lastSelfRating == null ? null : (String(value.lastSelfRating) as OutputSelfRating),
    status: String(value.status) as OutputTaskStatus,
    lastPracticedAt:
      value.lastPracticedAt == null ? null : toIso(value.lastPracticedAt),
    updatedAt: toIso(value.updatedAt),
  };
}

export async function listOutputProgress(
  connection: PoolConnection,
  userId: string,
): Promise<OutputProgressRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? ORDER BY updatedAt DESC`,
    [userId],
  );
  return rows.map(mapOutputProgressRow);
}

export async function getOutputProgress(
  connection: PoolConnection,
  userId: string,
  taskId: string,
): Promise<OutputProgressRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `${selectProgressSql()} WHERE userId = ? AND taskId = ? LIMIT 1`,
    [userId, taskId],
  );
  return rows[0] ? mapOutputProgressRow(rows[0]) : undefined;
}

export async function claimOutputEvent(
  connection: PoolConnection,
  input: {
    idempotencyKey: string;
    userId: string;
    taskId: string;
    eventType: OutputEventType;
    occurredAt: string;
  },
): Promise<boolean> {
  try {
    await connection.execute(
      `INSERT INTO output_event_keys
        (idempotencyKey, userId, taskId, eventType, occurredAt)
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.idempotencyKey,
        input.userId,
        input.taskId,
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

export async function recordOutputEvent(
  connection: PoolConnection,
  input: {
    userId: string;
    task: OutputTask;
    eventType: OutputEventType;
    occurredAt: string;
  },
): Promise<void> {
  const occurredAt = new Date(input.occurredAt);
  const { task } = input;

  if (input.eventType === "complete_session") {
    await connection.execute(
      `INSERT INTO output_progress
        (userId, taskId, level, taskType, sourceType, sourceId,
         completionCount, status, lastPracticedAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 1, 'learning', ?, ?)
       ON DUPLICATE KEY UPDATE
         completionCount = completionCount + 1,
         status = IF(status = 'new', 'learning', status),
         lastPracticedAt = VALUES(lastPracticedAt),
         updatedAt = VALUES(updatedAt)`,
      [
        input.userId,
        task.id,
        task.level,
        task.taskType,
        task.sourceType,
        task.sourceId,
        occurredAt,
        occurredAt,
      ],
    );
    return;
  }

  const column = eventColumns[input.eventType];
  await connection.execute(
    `INSERT INTO output_progress
      (userId, taskId, level, taskType, sourceType, sourceId,
       ${column}, status, lastPracticedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, 1, 'learning', ?, ?)
     ON DUPLICATE KEY UPDATE
       ${column} = ${column} + 1,
       status = IF(status = 'new', 'learning', status),
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [
      input.userId,
      task.id,
      task.level,
      task.taskType,
      task.sourceType,
      task.sourceId,
      occurredAt,
      occurredAt,
    ],
  );
}

export async function recordOutputSubmission(
  connection: PoolConnection,
  input: {
    userId: string;
    task: OutputTask;
    submitted: string;
    status: OutputTaskStatus;
    occurredAt: string;
  },
): Promise<void> {
  const occurredAt = new Date(input.occurredAt);
  await connection.execute(
    `INSERT INTO output_progress
      (userId, taskId, level, taskType, sourceType, sourceId,
       practiceCount, completionCount, lastSubmission, status, lastPracticedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       practiceCount = practiceCount + 1,
       completionCount = completionCount + 1,
       lastSubmission = VALUES(lastSubmission),
       status = VALUES(status),
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [
      input.userId,
      input.task.id,
      input.task.level,
      input.task.taskType,
      input.task.sourceType,
      input.task.sourceId,
      input.submitted,
      input.status,
      occurredAt,
      occurredAt,
    ],
  );
}

export async function recordOutputSelfRating(
  connection: PoolConnection,
  input: {
    userId: string;
    task: OutputTask;
    rating: OutputSelfRating;
    status: OutputTaskStatus;
    occurredAt: string;
  },
): Promise<void> {
  const occurredAt = new Date(input.occurredAt);
  await connection.execute(
    `INSERT INTO output_progress
      (userId, taskId, level, taskType, sourceType, sourceId,
       practiceCount, lastSelfRating, status, lastPracticedAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       practiceCount = practiceCount + 1,
       lastSelfRating = VALUES(lastSelfRating),
       status = VALUES(status),
       lastPracticedAt = VALUES(lastPracticedAt),
       updatedAt = VALUES(updatedAt)`,
    [
      input.userId,
      input.task.id,
      input.task.level,
      input.task.taskType,
      input.task.sourceType,
      input.task.sourceId,
      input.rating,
      input.status,
      occurredAt,
      occurredAt,
    ],
  );
}

function selectProgressSql(): string {
  return `SELECT userId, taskId, level, taskType, sourceType, sourceId,
    practiceCount, completionCount, hintRevealCount, sampleRevealCount,
    lastSubmission, lastSelfRating, status, lastPracticedAt, updatedAt
    FROM output_progress`;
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
