import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import type { SessionTaskRecord } from "@/lib/learning/core-types";
import {
  completeSession,
  getOrCreateTodaySession,
  submitSessionAnswer,
  updateDailyGoal,
} from "@/lib/learning/session-service";
import { loadLocalEnv } from "./load-local-env";

const USER_ID = "verify-daily-loop-user";
const CORRECT_KEY = "verify-daily-loop-correct";
const INCORRECT_KEY = "verify-daily-loop-incorrect";

type CountRow = RowDataPacket & { count: number };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function firstAcceptedAnswer(task: SessionTaskRecord): unknown {
  const accepted = task.answer?.accepted;
  return Array.isArray(accepted) ? accepted[0] : undefined;
}

async function resetVerificationData(pool: Pool) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(
      "DELETE FROM session_tasks WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      "DELETE FROM study_sessions WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      "DELETE FROM answer_events WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      "DELETE FROM memory_states WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      "DELETE FROM mastery_states WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      "DELETE FROM daily_goals WHERE userId = ?",
      [USER_ID],
    );
    await connection.execute(
      `INSERT INTO users (id, displayName, createdAt)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE displayName = VALUES(displayName)`,
      [USER_ID, "Daily loop verifier", new Date()],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function countRetryTasks(pool: Pool, sessionId: string, sourceTaskId: string) {
  const [rows] = await pool.execute<CountRow[]>(
    `SELECT COUNT(*) AS count
     FROM session_tasks
     WHERE sessionId = ? AND sourceTaskId = ? AND segment = 'retry'`,
    [sessionId, sourceTaskId],
  );

  return Number(rows[0]?.count ?? 0);
}

loadLocalEnv();

async function main() {
  const pool = await getDb();

  try {
    await resetVerificationData(pool);
    await updateDailyGoal({ userId: USER_ID, targetMinutes: 15 });

    const created = await getOrCreateTodaySession({ userId: USER_ID });
    const questionTasks = created.tasks.filter(
      (task) => task.segment !== "summary" && task.questionType !== null,
    );

    assert(created.session.status === "active", "Expected an active daily session.");
    assert(created.session.targetMinutes === 15, "Expected a 15 minute session.");
    assert(questionTasks.length >= 2, "Expected at least two pending question tasks.");

    const correctTask = questionTasks[0];
    const incorrectTask = questionTasks[1];
    const acceptedAnswer = firstAcceptedAnswer(correctTask);

    assert(acceptedAnswer !== undefined, "Expected the correct task to have an accepted answer.");

    const correctResult = await submitSessionAnswer({
      userId: USER_ID,
      sessionId: created.session.id,
      taskId: correctTask.id,
      idempotencyKey: CORRECT_KEY,
      submittedAnswer: acceptedAnswer,
      responseTimeMs: 900,
    });
    assert(correctResult.feedback.kind === "correct", "Expected correct answer feedback.");

    const incorrectResult = await submitSessionAnswer({
      userId: USER_ID,
      sessionId: created.session.id,
      taskId: incorrectTask.id,
      idempotencyKey: INCORRECT_KEY,
      submittedAnswer: "__incorrect_answer__",
      responseTimeMs: 1_200,
    });
    assert(incorrectResult.feedback.kind === "incorrect", "Expected incorrect answer feedback.");
    assert(incorrectResult.feedback.willRetry, "Expected the incorrect answer to schedule a retry.");

    const retryCount = await countRetryTasks(pool, created.session.id, incorrectTask.id);
    assert(retryCount === 1, `Expected one delayed retry task, got ${retryCount}.`);

    const completed = await completeSession({
      userId: USER_ID,
      sessionId: created.session.id,
    });
    assert(completed.session.status === "completed", "Expected the session to be completed.");
    assert(completed.summary.correctCount === 1, "Expected one correct answer in the summary.");
    assert(completed.summary.incorrectCount === 1, "Expected one incorrect answer in the summary.");

    console.log(
      JSON.stringify(
        {
          ok: true,
          sessionId: completed.session.id,
          targetMinutes: completed.session.targetMinutes,
          retryTasksScheduled: retryCount,
          summary: completed.summary,
        },
        null,
        2,
      ),
    );
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
