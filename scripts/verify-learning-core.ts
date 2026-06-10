import type { RowDataPacket } from "mysql2/promise";
import { allKana } from "@/lib/content/kana";
import { getDb } from "@/lib/db/pool";
import { getMasteryState, getMemoryState } from "@/lib/db/repositories/learning-repository";
import { submitAnswer } from "@/lib/learning/answer-service";
import { loadLocalEnv } from "./load-local-env";

const USER_ID = "verify-user";
const KANA_ID = "kana-a";
const TEMPLATE_ID = "kana-a-typed-recall";
const IDEMPOTENCY_KEY = "verify-learning-core-kana-a";

type CountRow = RowDataPacket & { count: number };
type TemplateCountRow = RowDataPacket & {
  primaryKnowledgeItemId: string;
  templateCount: number;
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function countRows(sql: string, params: unknown[] = []) {
  const pool = await getDb();
  const [rows] = await pool.execute<CountRow[]>(sql, params);
  return Number(rows[0]?.count ?? 0);
}

loadLocalEnv();

async function main() {
  const pool = await getDb();
  const connection = await pool.getConnection();

  try {
    await connection.execute(
      "INSERT IGNORE INTO users (id, displayName, createdAt) VALUES (?, ?, ?)",
      [USER_ID, "Learning core verifier", new Date().toISOString()],
    );
    await connection.execute("DELETE FROM answer_events WHERE idempotencyKey = ?", [
      IDEMPOTENCY_KEY,
    ]);
    await connection.execute("DELETE FROM memory_states WHERE userId = ? AND knowledgeItemId = ?", [
      USER_ID,
      KANA_ID,
    ]);
    await connection.execute("DELETE FROM mastery_states WHERE userId = ? AND knowledgeItemId = ?", [
      USER_ID,
      KANA_ID,
    ]);

    assert(
      (await countRows("SELECT COUNT(*) AS count FROM courses WHERE id = ?", ["course-n5"])) === 1,
      "Expected course-n5 to exist.",
    );
    assert(
      (await countRows("SELECT COUNT(*) AS count FROM topics WHERE id = ?", [
        "topic-kana-foundation",
      ])) === 1,
      "Expected topic-kana-foundation to exist.",
    );

    const knowledgeItemCount = await countRows(
      "SELECT COUNT(*) AS count FROM knowledge_items WHERE topicId = ? AND kind = ?",
      ["topic-kana-foundation", "kana"],
    );
    assert(
      knowledgeItemCount === allKana.length,
      `Expected ${allKana.length} kana knowledge items, got ${knowledgeItemCount}.`,
    );

    const [templateRows] = await connection.execute<TemplateCountRow[]>(
      `SELECT primaryKnowledgeItemId, COUNT(*) AS templateCount
       FROM question_templates
       WHERE primaryKnowledgeItemId IN (
         SELECT id FROM knowledge_items WHERE topicId = ? AND kind = ?
       )
       GROUP BY primaryKnowledgeItemId`,
      ["topic-kana-foundation", "kana"],
    );

    assert(
      templateRows.length === allKana.length,
      `Expected template groups for ${allKana.length} kana, got ${templateRows.length}.`,
    );

    const badTemplateCounts = templateRows.filter((row) => Number(row.templateCount) !== 3);
    assert(
      badTemplateCounts.length === 0,
      `Expected every kana to have 3 question templates; mismatches: ${badTemplateCounts
        .map((row) => `${row.primaryKnowledgeItemId}:${row.templateCount}`)
        .join(", ")}`,
    );

    const firstResult = await submitAnswer({
      idempotencyKey: IDEMPOTENCY_KEY,
      userId: USER_ID,
      knowledgeItemId: KANA_ID,
      questionTemplateId: TEMPLATE_ID,
      questionType: "typed_recall",
      phase: "lesson",
      evaluation: {
        source: "server",
        submittedAnswer: "a",
        acceptedAnswers: ["a"],
      },
      responseTimeMs: 1_200,
      usedHint: false,
      uncertain: false,
      questionDifficulty: 0.2,
      occurredAt: new Date().toISOString(),
    });

    const duplicateResult = await submitAnswer({
      idempotencyKey: IDEMPOTENCY_KEY,
      userId: USER_ID,
      knowledgeItemId: KANA_ID,
      questionTemplateId: TEMPLATE_ID,
      questionType: "typed_recall",
      phase: "lesson",
      evaluation: {
        source: "server",
        submittedAnswer: "a",
        acceptedAnswers: ["a"],
      },
      responseTimeMs: 1_200,
      usedHint: false,
      uncertain: false,
      questionDifficulty: 0.2,
      occurredAt: new Date().toISOString(),
    });

    assert(duplicateResult.duplicate === true, "Expected the second answer submit to be duplicate.");

    const eventCount = await countRows(
      "SELECT COUNT(*) AS count FROM answer_events WHERE idempotencyKey = ?",
      [IDEMPOTENCY_KEY],
    );
    assert(eventCount === 1, `Expected exactly one answer event for ${IDEMPOTENCY_KEY}, got ${eventCount}.`);

    const memory = await getMemoryState(connection, USER_ID, KANA_ID);
    const mastery = await getMasteryState(connection, USER_ID, KANA_ID);

    assert(memory !== undefined, "Expected memory state for kana-a.");
    assert(mastery !== undefined, "Expected mastery state for kana-a.");
    assert(
      new Date(memory.dueAt).getTime() > Date.now(),
      `Expected future memory due date, got ${memory.dueAt}.`,
    );
    assert(mastery.level !== "not_started", `Expected mastery level beyond not_started, got ${mastery.level}.`);

    console.log(
      JSON.stringify(
        {
          ok: true,
          firstDuplicate: firstResult.duplicate,
          duplicate: duplicateResult.duplicate,
          answerEventsForKey: eventCount,
          memoryDueAt: memory.dueAt,
          masteryLevel: mastery.level,
        },
        null,
        2,
      ),
    );
  } finally {
    connection.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
