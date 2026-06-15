import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import {
  getOrCreateTodaySession,
  submitSessionAnswer,
  updateDailyGoal,
} from "@/lib/learning/session-service";
import { loadLocalEnv } from "./load-local-env";

const USER_ID = "verify-n5-curriculum-user";
const TOPIC_CODES = [
  "greetings-self-introduction",
  "numbers-time",
  "family-daily-life",
];

type CountRow = RowDataPacket & { count: number };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function count(pool: Pool, sql: string, params: unknown[] = []) {
  const [rows] = await pool.execute<CountRow[]>(sql, params);
  return Number(rows[0]?.count ?? 0);
}

async function resetUser(pool: Pool) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("DELETE FROM session_tasks WHERE userId = ?", [USER_ID]);
    await connection.execute("DELETE FROM study_sessions WHERE userId = ?", [USER_ID]);
    await connection.execute("DELETE FROM answer_events WHERE userId = ?", [USER_ID]);
    await connection.execute("DELETE FROM memory_states WHERE userId = ?", [USER_ID]);
    await connection.execute("DELETE FROM mastery_states WHERE userId = ?", [USER_ID]);
    await connection.execute("DELETE FROM daily_goals WHERE userId = ?", [USER_ID]);
    await connection.execute(
      `INSERT INTO users (id, displayName, createdAt)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE displayName = VALUES(displayName)`,
      [USER_ID, "N5 curriculum verifier", new Date()],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

loadLocalEnv();

async function main() {
  const pool = await getDb();

  try {
    const placeholders = TOPIC_CODES.map(() => "?").join(", ");
    const topicCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM topics WHERE code IN (${placeholders}) AND active = 1`,
      TOPIC_CODES,
    );
    assert(topicCount === 3, `Expected 3 active N5 topics, got ${topicCount}.`);

    const lessonCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM lesson_units lu
       JOIN topics t ON t.id = lu.topicId
       WHERE t.code IN (${placeholders}) AND lu.active = 1`,
      TOPIC_CODES,
    );
    assert(lessonCount === 15, `Expected 15 active lessons, got ${lessonCount}.`);

    const itemCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM knowledge_items ki
       JOIN topics t ON t.id = ki.topicId
       WHERE t.code IN (${placeholders}) AND ki.active = 1`,
      TOPIC_CODES,
    );
    const explanationCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM explanations e
       JOIN knowledge_items ki ON ki.id = e.knowledgeItemId
       JOIN topics t ON t.id = ki.topicId
       WHERE t.code IN (${placeholders})`,
      TOPIC_CODES,
    );
    assert(
      explanationCount === itemCount,
      `Expected one explanation per item (${itemCount}), got ${explanationCount}.`,
    );

    const insufficientTemplateCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM (
         SELECT ki.id
         FROM knowledge_items ki
         JOIN topics t ON t.id = ki.topicId
         LEFT JOIN question_templates qt
           ON qt.primaryKnowledgeItemId = ki.id AND qt.active = 1
         WHERE t.code IN (${placeholders}) AND ki.active = 1
         GROUP BY ki.id
         HAVING COUNT(DISTINCT qt.questionType) < 2
       ) invalid_items`,
      TOPIC_CODES,
    );
    assert(
      insufficientTemplateCount === 0,
      `${insufficientTemplateCount} items have fewer than two active question types.`,
    );

    const brokenReferenceCount = await count(
      pool,
      `SELECT (
         (SELECT COUNT(*) FROM lesson_unit_items li
          LEFT JOIN lesson_units lu ON lu.id = li.lessonUnitId
          LEFT JOIN knowledge_items ki ON ki.id = li.knowledgeItemId
          WHERE lu.id IS NULL OR ki.id IS NULL)
         +
         (SELECT COUNT(*) FROM explanations e
          LEFT JOIN knowledge_items ki ON ki.id = e.knowledgeItemId
          WHERE ki.id IS NULL)
         +
         (SELECT COUNT(*) FROM confusion_links cl
          LEFT JOIN knowledge_items source ON source.id = cl.sourceKnowledgeItemId
          LEFT JOIN knowledge_items target ON target.id = cl.targetKnowledgeItemId
          WHERE source.id IS NULL OR target.id IS NULL)
       ) AS count`,
    );
    assert(brokenReferenceCount === 0, `Found ${brokenReferenceCount} broken references.`);

    await resetUser(pool);
    await updateDailyGoal({ userId: USER_ID, targetMinutes: 15 });
    const created = await getOrCreateTodaySession({ userId: USER_ID });
    const questionTasks = created.tasks.filter(
      (task) => task.segment !== "summary" && task.knowledgeItemId !== null,
    );
    assert(questionTasks.length > 0, "Expected the N5 session to contain question tasks.");
    assert(
      questionTasks.every((task) => task.knowledgeItemId?.startsWith("word-")),
      "Expected the first N5 lesson to use its greeting vocabulary items.",
    );

    const sourceTask = questionTasks[0];
    const result = await submitSessionAnswer({
      userId: USER_ID,
      sessionId: created.session.id,
      taskId: sourceTask.id,
      idempotencyKey: "verify-n5-curriculum-incorrect",
      submittedAnswer: "__incorrect_answer__",
      responseTimeMs: 1_000,
    });
    assert(result.feedback.kind === "incorrect", "Expected incorrect N5 feedback.");
    assert(result.feedback.willRetry, "Expected a transformed N5 retry.");

    const retryCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM session_tasks
       WHERE sessionId = ? AND sourceTaskId = ? AND segment = 'retry'`,
      [created.session.id, sourceTask.id],
    );
    assert(retryCount === 1, `Expected one N5 retry task, got ${retryCount}.`);

    console.log(
      JSON.stringify(
        {
          ok: true,
          topics: topicCount,
          lessons: lessonCount,
          items: itemCount,
          explanations: explanationCount,
          sessionId: created.session.id,
          firstLessonTaskCount: questionTasks.length,
          retryTasksScheduled: retryCount,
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
