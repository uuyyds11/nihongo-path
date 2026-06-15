import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import {
  getLearningPath,
  getOrCreatePlacement,
  saveManualLearningPath,
} from "@/lib/placement/service";
import { loadLocalEnv } from "./load-local-env";

const USER_ID = "verify-placement-user";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function reset(pool: Pool) {
  await pool.execute(
    "DELETE FROM placement_answers WHERE userId = ?",
    [USER_ID],
  );
  await pool.execute(
    "DELETE FROM placement_attempts WHERE userId = ?",
    [USER_ID],
  );
  await pool.execute(
    "DELETE FROM route_confirmations WHERE userId = ?",
    [USER_ID],
  );
  await pool.execute(
    "DELETE FROM user_learning_preferences WHERE userId = ?",
    [USER_ID],
  );
}

loadLocalEnv();

async function main() {
  const pool = await getDb();
  try {
    await reset(pool);
    const selection = await saveManualLearningPath({
      userId: USER_ID,
      level: "n3",
    });
    assert(
      selection.preference.currentLevel === "n3",
      "Expected N3 preference.",
    );
    assert(
      selection.confirmations.length === 6,
      `Expected six lower topics, got ${selection.confirmations.length}.`,
    );

    const first = await getOrCreatePlacement({ userId: USER_ID });
    const resumed = await getOrCreatePlacement({ userId: USER_ID });
    assert(
      first.attempt.id === resumed.attempt.id,
      "Expected the active attempt to resume.",
    );

    const path = await getLearningPath({ userId: USER_ID });
    assert(path.preference?.currentLevel === "n3", "Expected stored N3 path.");

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS count
       FROM placement_attempts
       WHERE userId = ? AND status = 'active'`,
      [USER_ID],
    );
    assert(Number(rows[0]?.count) === 1, "Expected one active attempt.");

    console.log(
      JSON.stringify(
        {
          ok: true,
          currentLevel: path.preference.currentLevel,
          pendingTopics: path.confirmations.length,
          resumedAttemptId: resumed.attempt.id,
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

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
