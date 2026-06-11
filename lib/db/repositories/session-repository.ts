import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  DailyGoalRecord,
  SessionSummaryRecord,
  SessionTaskRecord,
  SessionTaskResult,
  StudySessionRecord,
} from "@/lib/learning/core-types";
import { coerceDailyGoalMinutes } from "@/lib/learning/daily-goal";

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    return JSON.parse(value) as Record<string, unknown>;
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error("Expected JSON object from repository row.");
}

function parseNullableJsonObject(value: unknown): Record<string, unknown> | null {
  return value === null || value === undefined ? null : parseJsonObject(value);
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

function toNullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function stringifyNullable(value: unknown | null): string | null {
  return value === null ? null : JSON.stringify(value);
}

function parseSummary(value: unknown): SessionSummaryRecord | null {
  return parseNullableJsonObject(value) as SessionSummaryRecord | null;
}

function parseTaskResult(value: unknown): SessionTaskResult | null {
  return parseNullableJsonObject(value) as SessionTaskResult | null;
}

export function mapDailyGoalRow(row: unknown): DailyGoalRecord {
  const goal = row as Record<string, unknown>;

  return {
    userId: String(goal.userId),
    targetMinutes: coerceDailyGoalMinutes(Number(goal.targetMinutes)),
    updatedAt: toDomainIso(goal.updatedAt),
  };
}

export function mapStudySessionRow(row: unknown): StudySessionRecord {
  const session = row as Record<string, unknown>;

  return {
    id: String(session.id),
    userId: String(session.userId),
    date: String(session.date),
    status: session.status as StudySessionRecord["status"],
    targetMinutes: coerceDailyGoalMinutes(Number(session.targetMinutes)),
    startedAt: toDomainIso(session.startedAt),
    completedAt: toNullableDomainIso(session.completedAt),
    summary: parseSummary(session.summaryJson),
  };
}

export function mapSessionTaskRow(row: unknown): SessionTaskRecord {
  const task = row as Record<string, unknown>;

  return {
    id: String(task.id),
    sessionId: String(task.sessionId),
    userId: String(task.userId),
    orderIndex: Number(task.orderIndex),
    segment: task.segment as SessionTaskRecord["segment"],
    status: task.status as SessionTaskRecord["status"],
    knowledgeItemId: toNullableString(task.knowledgeItemId),
    questionTemplateId: toNullableString(task.questionTemplateId),
    questionType:
      task.questionType === null || task.questionType === undefined
        ? null
        : (String(task.questionType) as SessionTaskRecord["questionType"]),
    prompt: parseNullableJsonObject(task.promptJson),
    answer: parseNullableJsonObject(task.answerJson),
    sourceTaskId: toNullableString(task.sourceTaskId),
    availableAtOrder:
      task.availableAtOrder === null || task.availableAtOrder === undefined
        ? null
        : Number(task.availableAtOrder),
    result: parseTaskResult(task.resultJson),
    completedAt: toNullableDomainIso(task.completedAt),
  };
}

export async function getDailyGoal(
  connection: PoolConnection,
  userId: string
): Promise<DailyGoalRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT userId, targetMinutes, updatedAt
     FROM daily_goals
     WHERE userId = ?
     LIMIT 1`,
    [userId]
  );

  return rows[0] === undefined ? undefined : mapDailyGoalRow(rows[0]);
}

export async function upsertDailyGoal(
  connection: PoolConnection,
  goal: DailyGoalRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO daily_goals (userId, targetMinutes, updatedAt)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       targetMinutes = VALUES(targetMinutes),
       updatedAt = VALUES(updatedAt)`,
    [goal.userId, goal.targetMinutes, toDbDate(goal.updatedAt)]
  );
}

export async function getTodaySession(
  connection: PoolConnection,
  userId: string,
  date: string
): Promise<StudySessionRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, userId, \`date\`, status, targetMinutes, startedAt, completedAt, summaryJson
     FROM study_sessions
     WHERE userId = ? AND \`date\` = ?
     LIMIT 1`,
    [userId, date]
  );

  return rows[0] === undefined ? undefined : mapStudySessionRow(rows[0]);
}

export async function getSessionById(
  connection: PoolConnection,
  sessionId: string
): Promise<StudySessionRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, userId, \`date\`, status, targetMinutes, startedAt, completedAt, summaryJson
     FROM study_sessions
     WHERE id = ?
     LIMIT 1`,
    [sessionId]
  );

  return rows[0] === undefined ? undefined : mapStudySessionRow(rows[0]);
}

export async function insertStudySession(
  connection: PoolConnection,
  session: StudySessionRecord
): Promise<void> {
  await connection.execute(
    `INSERT INTO study_sessions
      (id, userId, \`date\`, status, targetMinutes, startedAt, completedAt, summaryJson)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.userId,
      session.date,
      session.status,
      session.targetMinutes,
      toDbDate(session.startedAt),
      toNullableDbDate(session.completedAt),
      stringifyNullable(session.summary),
    ]
  );
}

export async function updateStudySessionSummary(
  connection: PoolConnection,
  session: StudySessionRecord
): Promise<void> {
  await connection.execute(
    `UPDATE study_sessions
     SET status = ?, completedAt = ?, summaryJson = ?
     WHERE id = ? AND userId = ?`,
    [
      session.status,
      toNullableDbDate(session.completedAt),
      stringifyNullable(session.summary),
      session.id,
      session.userId,
    ]
  );
}

export async function listSessionTasks(
  connection: PoolConnection,
  sessionId: string
): Promise<SessionTaskRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, sessionId, userId, orderIndex, segment, status, knowledgeItemId,
            questionTemplateId, questionType, promptJson, answerJson, sourceTaskId,
            availableAtOrder, resultJson, completedAt
     FROM session_tasks
     WHERE sessionId = ?
     ORDER BY orderIndex ASC`,
    [sessionId]
  );

  return rows.map(mapSessionTaskRow);
}

export async function getSessionTask(
  connection: PoolConnection,
  taskId: string
): Promise<SessionTaskRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, sessionId, userId, orderIndex, segment, status, knowledgeItemId,
            questionTemplateId, questionType, promptJson, answerJson, sourceTaskId,
            availableAtOrder, resultJson, completedAt
     FROM session_tasks
     WHERE id = ?
     LIMIT 1`,
    [taskId]
  );

  return rows[0] === undefined ? undefined : mapSessionTaskRow(rows[0]);
}

export async function insertSessionTasks(
  connection: PoolConnection,
  tasks: SessionTaskRecord[]
): Promise<void> {
  for (const task of tasks) {
    await connection.execute(
      `INSERT INTO session_tasks
        (id, sessionId, userId, orderIndex, segment, status, knowledgeItemId,
         questionTemplateId, questionType, promptJson, answerJson, sourceTaskId,
         availableAtOrder, resultJson, completedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.id,
        task.sessionId,
        task.userId,
        task.orderIndex,
        task.segment,
        task.status,
        task.knowledgeItemId,
        task.questionTemplateId,
        task.questionType,
        stringifyNullable(task.prompt),
        stringifyNullable(task.answer),
        task.sourceTaskId,
        task.availableAtOrder,
        stringifyNullable(task.result),
        toNullableDbDate(task.completedAt),
      ]
    );
  }
}

export async function replaceSessionTasks(
  connection: PoolConnection,
  tasks: SessionTaskRecord[]
): Promise<void> {
  const sessionId = tasks[0]?.sessionId;

  if (sessionId === undefined) {
    return;
  }

  await connection.execute("DELETE FROM session_tasks WHERE sessionId = ?", [sessionId]);
  await insertSessionTasks(connection, tasks);
}

export async function updateSessionTaskResult(
  connection: PoolConnection,
  task: SessionTaskRecord
): Promise<void> {
  await connection.execute(
    `UPDATE session_tasks
     SET status = ?, resultJson = ?, completedAt = ?
     WHERE id = ? AND sessionId = ?`,
    [
      task.status,
      stringifyNullable(task.result),
      toNullableDbDate(task.completedAt),
      task.id,
      task.sessionId,
    ]
  );
}

export async function listCompletedStudyDates(
  connection: PoolConnection,
  userId: string,
): Promise<string[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT DISTINCT DATE_FORMAT(\`date\`, '%Y-%m-%d') AS studyDate
     FROM study_sessions
     WHERE userId = ? AND status = 'completed'
     ORDER BY studyDate DESC`,
    [userId],
  );
  return rows.map((row) => String(row.studyDate));
}

export async function countDueMemoryStates(
  connection: PoolConnection,
  userId: string,
  now: string,
): Promise<number> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT knowledgeItemId) AS dueCount
     FROM memory_states
     WHERE userId = ? AND dueAt <= ?`,
    [userId, now],
  );
  return Number(rows[0]?.dueCount ?? 0);
}
