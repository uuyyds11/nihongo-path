import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import { outputCatalog } from "@/lib/output/catalog";
import {
  submitOutputPractice,
  submitOutputSelfRating,
  trackOutputEvent,
} from "@/lib/output/service";
import { loadLocalEnv } from "./load-local-env";

const userId = "verify-output-user";

loadLocalEnv();

async function main() {
  const pool = await getDb();
  const task = outputCatalog[0];
  if (!task) throw new Error("Output catalog is empty.");

  try {
    await reset(pool);
    await verifyTables(pool);

    const firstEvent = await trackOutputEvent({
      userId,
      taskId: task.id,
      eventType: "reveal_sample",
      idempotencyKey: "verify-output-sample",
    });
    const duplicateEvent = await trackOutputEvent({
      userId,
      taskId: task.id,
      eventType: "reveal_sample",
      idempotencyKey: "verify-output-sample",
    });
    if (firstEvent.duplicate || !duplicateEvent.duplicate) {
      throw new Error("Output event idempotency failed.");
    }

    const submitted = `${task.keywords[0] ?? "日本語"} ${task.sampleAnswer}`;
    const practice = await submitOutputPractice({
      userId,
      taskId: task.id,
      submitted,
      responseTimeMs: 2_000,
      idempotencyKey: "verify-output-submit",
    });
    if (!practice.evaluation.accepted || !practice.answer.isCorrect) {
      throw new Error("Output text practice did not produce correct evidence.");
    }

    await submitOutputSelfRating({
      userId,
      taskId: task.id,
      rating: "steady",
      responseTimeMs: 1_000,
      idempotencyKey: "verify-output-rating",
    });

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT practiceCount, completionCount, sampleRevealCount,
              lastSelfRating, status
       FROM output_progress
       WHERE userId = ? AND taskId = ?`,
      [userId, task.id],
    );
    const progress = rows[0];
    if (
      !progress ||
      Number(progress.practiceCount) < 2 ||
      Number(progress.completionCount) < 1 ||
      Number(progress.sampleRevealCount) !== 1 ||
      String(progress.lastSelfRating) !== "steady" ||
      String(progress.status) !== "steady"
    ) {
      throw new Error("Output progress verification failed.");
    }

    const [answerRows] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS count
       FROM answer_events
       WHERE userId = ?`,
      [userId],
    );
    if (Number(answerRows[0]?.count) !== 2) {
      throw new Error("Expected text output and self-rating answer evidence.");
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          migration: "20260616_output_lab",
          taskCount: outputCatalog.length,
          verifiedTask: task.id,
          status: String(progress.status),
          answerEvidenceCount: Number(answerRows[0]?.count),
        },
        null,
        2,
      ),
    );
  } finally {
    await reset(pool);
    await pool.end();
  }
}

async function verifyTables(pool: Pool) {
  const [rows] = await pool.query<(RowDataPacket & { tableName: string })[]>(
    `SELECT TABLE_NAME AS tableName
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('output_progress', 'output_event_keys')`,
  );
  const tables = new Set(rows.map((row) => String(row.tableName)));
  if (!tables.has("output_progress") || !tables.has("output_event_keys")) {
    throw new Error("Output lab tables are missing.");
  }
}

async function reset(pool: Pool) {
  await pool.execute("DELETE FROM output_event_keys WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM output_progress WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM answer_events WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM memory_states WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM mastery_states WHERE userId = ?", [userId]);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
