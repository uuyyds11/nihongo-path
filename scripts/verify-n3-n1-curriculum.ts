import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import { loadLocalEnv } from "./load-local-env";

const COURSE_IDS = ["course-n3", "course-n2", "course-n1"];
const TOPIC_CODES = [
  "n3-causes-conditions",
  "n3-workplace-reports",
  "n3-explanatory-opinions",
  "n2-formal-procedures",
  "n2-comparison-judgment",
  "n2-news-society",
  "n1-stance-nuance",
  "n1-logical-arguments",
  "n1-media-synthesis",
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
    const coursePlaceholders = COURSE_IDS.map(() => "?").join(", ");
    const topicPlaceholders = TOPIC_CODES.map(() => "?").join(", ");
    const courseCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM courses
       WHERE id IN (${coursePlaceholders}) AND active = 1`,
      COURSE_IDS,
    );
    const topicCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM topics
       WHERE code IN (${topicPlaceholders}) AND active = 1`,
      TOPIC_CODES,
    );
    const lessonCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM lesson_units lu
       JOIN topics t ON t.id = lu.topicId
       WHERE t.code IN (${topicPlaceholders}) AND lu.active = 1`,
      TOPIC_CODES,
    );
    const itemCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM knowledge_items ki
       JOIN topics t ON t.id = ki.topicId
       WHERE t.code IN (${topicPlaceholders}) AND ki.active = 1`,
      TOPIC_CODES,
    );
    const invalidTemplateCount = await count(
      pool,
      `SELECT COUNT(*) AS count FROM (
         SELECT ki.id
         FROM knowledge_items ki
         JOIN topics t ON t.id = ki.topicId
         LEFT JOIN question_templates qt
           ON qt.primaryKnowledgeItemId = ki.id AND qt.active = 1
         WHERE t.code IN (${topicPlaceholders}) AND ki.active = 1
         GROUP BY ki.id
         HAVING COUNT(DISTINCT qt.questionType) < 2
       ) invalid_items`,
      TOPIC_CODES,
    );

    assert(courseCount === 3, `Expected three advanced courses, got ${courseCount}.`);
    assert(topicCount === 9, `Expected nine advanced topics, got ${topicCount}.`);
    assert(lessonCount === 27, `Expected 27 advanced lessons, got ${lessonCount}.`);
    assert(itemCount >= 72, `Expected at least 72 advanced items, got ${itemCount}.`);
    assert(
      invalidTemplateCount === 0,
      `${invalidTemplateCount} advanced items have fewer than two question types.`,
    );

    console.log(
      JSON.stringify(
        {
          ok: true,
          courses: courseCount,
          topics: topicCount,
          lessons: lessonCount,
          items: itemCount,
          invalidTemplateCount,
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
