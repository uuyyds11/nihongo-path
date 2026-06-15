import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import { loadLocalEnv } from "./load-local-env";

const TOPIC_CODES = [
  "n4-verb-forms",
  "n4-experiences-plans",
  "n4-requests-rules",
];

type CountRow = RowDataPacket & { count: number };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function count(pool: Pool, sql: string, params: unknown[] = []) {
  const [rows] = await pool.execute<CountRow[]>(sql, params);
  return Number(rows[0]?.count ?? 0);
}

loadLocalEnv();

async function main() {
  const pool = await getDb();

  try {
    const placeholders = TOPIC_CODES.map(() => "?").join(", ");
    const courseCount = await count(
      pool,
      "SELECT COUNT(*) AS count FROM courses WHERE id = 'course-n4' AND active = 1",
    );
    const topicCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM topics
       WHERE courseId = 'course-n4' AND code IN (${placeholders}) AND active = 1`,
      TOPIC_CODES,
    );
    const lessonCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM lesson_units lu
       JOIN topics t ON t.id = lu.topicId
       WHERE t.code IN (${placeholders}) AND lu.active = 1`,
      TOPIC_CODES,
    );
    const itemCount = await count(
      pool,
      `SELECT COUNT(*) AS count
       FROM knowledge_items ki
       JOIN topics t ON t.id = ki.topicId
       WHERE t.code IN (${placeholders}) AND ki.active = 1`,
      TOPIC_CODES,
    );
    const invalidTemplateCount = await count(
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

    assert(courseCount === 1, `Expected one active N4 course, got ${courseCount}.`);
    assert(topicCount === 3, `Expected three active N4 topics, got ${topicCount}.`);
    assert(lessonCount === 9, `Expected nine active N4 lessons, got ${lessonCount}.`);
    assert(itemCount >= 35, `Expected at least 35 N4 items, got ${itemCount}.`);
    assert(
      invalidTemplateCount === 0,
      `${invalidTemplateCount} N4 items have fewer than two active question types.`,
    );

    console.log(JSON.stringify({
      ok: true,
      courses: courseCount,
      topics: topicCount,
      lessons: lessonCount,
      items: itemCount,
      invalidTemplateCount,
    }, null, 2));
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
