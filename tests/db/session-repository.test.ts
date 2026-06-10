import type { PoolConnection } from "mysql2/promise";
import { describe, expect, it } from "vitest";
import {
  getDailyGoal,
  getTodaySession,
  insertSessionTasks,
  insertStudySession,
  listSessionTasks,
  mapDailyGoalRow,
  mapSessionTaskRow,
  mapStudySessionRow,
  updateSessionTaskResult,
  updateStudySessionSummary,
  upsertDailyGoal,
} from "@/lib/db/repositories/session-repository";
import type {
  SessionTaskRecord,
  StudySessionRecord,
} from "@/lib/learning/core-types";

type ExecuteCall = {
  sql: string;
  params: unknown[];
};

function createFakeConnection(rows: unknown[] = []) {
  const calls: ExecuteCall[] = [];
  const connection = {
    execute: async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params: [...params] });
      return [rows, []];
    },
  } as unknown as PoolConnection;

  return { connection, calls };
}

function normalizeSql(sql: string) {
  return sql.replace(/\s+/g, " ").trim();
}

function expectSqlContains(call: ExecuteCall, fragment: string) {
  expect(normalizeSql(call.sql)).toContain(fragment);
}

function representativeSession(): StudySessionRecord {
  return {
    id: "session-1",
    userId: "user-1",
    date: "2026-06-10",
    status: "active",
    targetMinutes: 15,
    startedAt: "2026-06-10T09:00:00.000Z",
    completedAt: null,
    summary: null,
  };
}

function representativeTask(): SessionTaskRecord {
  return {
    id: "task-1",
    sessionId: "session-1",
    userId: "user-1",
    orderIndex: 1,
    segment: "warmup",
    status: "pending",
    knowledgeItemId: "kana-a",
    questionTemplateId: "kana-a-typed-recall",
    questionType: "typed_recall",
    prompt: { text: "あ" },
    answer: { accepted: ["a"] },
    sourceTaskId: null,
    availableAtOrder: null,
    result: null,
    completedAt: null,
  };
}

describe("session repository mappers", () => {
  it("maps daily goal rows", () => {
    expect(
      mapDailyGoalRow({
        userId: "user-1",
        targetMinutes: "15",
        updatedAt: "2026-06-10 09:00:00.000",
      })
    ).toEqual({
      userId: "user-1",
      targetMinutes: 15,
      updatedAt: "2026-06-10T09:00:00.000Z",
    });
  });

  it("maps study session rows with nullable or JSON summary", () => {
    expect(
      mapStudySessionRow({
        id: "session-1",
        userId: "user-1",
        date: "2026-06-10",
        status: "completed",
        targetMinutes: 20,
        startedAt: "2026-06-10 09:00:00.000",
        completedAt: "2026-06-10 09:20:00.000",
        summaryJson: "{\"completedTaskCount\":2,\"correctCount\":1,\"incorrectCount\":1,\"practicedItemIds\":[\"kana-a\"],\"weakItemIds\":[\"kana-i\"],\"retryTaskCount\":1,\"nextAction\":\"明天继续\"}",
      })
    ).toEqual({
      id: "session-1",
      userId: "user-1",
      date: "2026-06-10",
      status: "completed",
      targetMinutes: 20,
      startedAt: "2026-06-10T09:00:00.000Z",
      completedAt: "2026-06-10T09:20:00.000Z",
      summary: {
        completedTaskCount: 2,
        correctCount: 1,
        incorrectCount: 1,
        practicedItemIds: ["kana-a"],
        weakItemIds: ["kana-i"],
        retryTaskCount: 1,
        nextAction: "明天继续",
      },
    });

    expect(
      mapStudySessionRow({
        ...representativeSession(),
        startedAt: new Date("2026-06-10T09:00:00.000Z"),
        summaryJson: null,
      })
    ).toEqual(representativeSession());
  });

  it("maps session task rows with nullable fields and parsed results", () => {
    const result = {
      idempotencyKey: "key-1",
      isCorrect: true,
      feedback: { kind: "correct", acceptedAnswer: "a", message: "回答正确。" },
    };

    expect(
      mapSessionTaskRow({
        ...representativeTask(),
        promptJson: "{\"text\":\"あ\"}",
        answerJson: { accepted: ["a"] },
        resultJson: JSON.stringify(result),
        completedAt: "2026-06-10 09:01:00.000",
      })
    ).toEqual({
      ...representativeTask(),
      result,
      completedAt: "2026-06-10T09:01:00.000Z",
    });
  });
});

describe("session repository SQL", () => {
  it("reads a daily goal with user-scoped SQL", async () => {
    const { connection, calls } = createFakeConnection([
      { userId: "user-1", targetMinutes: 10, updatedAt: "2026-06-10 09:00:00.000" },
    ]);

    const goal = await getDailyGoal(connection, "user-1");

    expectSqlContains(calls[0], "FROM daily_goals WHERE userId = ? LIMIT 1");
    expect(calls[0].params).toEqual(["user-1"]);
    expect(goal?.targetMinutes).toBe(10);
  });

  it("upserts a daily goal", async () => {
    const { connection, calls } = createFakeConnection();

    await upsertDailyGoal(connection, {
      userId: "user-1",
      targetMinutes: 20,
      updatedAt: "2026-06-10T09:00:00.000Z",
    });

    expect(calls[0].sql).toContain("INSERT INTO daily_goals");
    expect(calls[0].sql).toMatch(/ON\s+DUPLICATE\s+KEY\s+UPDATE/i);
    expect(calls[0].params.slice(0, 2)).toEqual(["user-1", 20]);
  });

  it("reads today's session by user and date", async () => {
    const { connection, calls } = createFakeConnection([
      { ...representativeSession(), startedAt: "2026-06-10 09:00:00.000", summaryJson: null },
    ]);

    const session = await getTodaySession(connection, "user-1", "2026-06-10");

    expectSqlContains(calls[0], "FROM study_sessions WHERE userId = ? AND `date` = ? LIMIT 1");
    expect(calls[0].params).toEqual(["user-1", "2026-06-10"]);
    expect(session?.id).toBe("session-1");
  });

  it("inserts and completes a study session", async () => {
    const { connection, calls } = createFakeConnection();
    const session = representativeSession();

    await insertStudySession(connection, session);
    await updateStudySessionSummary(connection, {
      ...session,
      status: "completed",
      completedAt: "2026-06-10T09:15:00.000Z",
      summary: {
        completedTaskCount: 1,
        correctCount: 1,
        incorrectCount: 0,
        practicedItemIds: ["kana-a"],
        weakItemIds: [],
        retryTaskCount: 0,
        nextAction: "明天继续",
      },
    });

    expect(calls[0].sql).toContain("INSERT INTO study_sessions");
    expectSqlContains(
      calls[1],
      "UPDATE study_sessions SET status = ?, completedAt = ?, summaryJson = ? WHERE id = ? AND userId = ?"
    );
  });

  it("lists session tasks by order and writes task state", async () => {
    const { connection, calls } = createFakeConnection([
      {
        ...representativeTask(),
        promptJson: { text: "あ" },
        answerJson: "{\"accepted\":[\"a\"]}",
        resultJson: null,
      },
    ]);

    const tasks = await listSessionTasks(connection, "session-1");
    await insertSessionTasks(connection, [representativeTask()]);
    await updateSessionTaskResult(connection, {
      ...representativeTask(),
      status: "completed",
      result: {
        idempotencyKey: "key-1",
        isCorrect: true,
        feedback: { kind: "correct", acceptedAnswer: "a", message: "回答正确。" },
      },
      completedAt: "2026-06-10T09:01:00.000Z",
    });

    expectSqlContains(calls[0], "FROM session_tasks WHERE sessionId = ? ORDER BY orderIndex ASC");
    expect(calls[0].params).toEqual(["session-1"]);
    expect(tasks).toHaveLength(1);
    expect(calls[1].sql).toContain("INSERT INTO session_tasks");
    expectSqlContains(
      calls[2],
      "UPDATE session_tasks SET status = ?, resultJson = ?, completedAt = ? WHERE id = ? AND sessionId = ?"
    );
  });
});
