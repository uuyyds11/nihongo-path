import type { Pool, RowDataPacket } from "mysql2/promise";
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";
import { dailyLoopMigration } from "@/lib/db/migrations/20260610-daily-loop";
import { n5CurriculumMigration } from "@/lib/db/migrations/20260611-n5-curriculum";
import { n4CurriculumMigration } from "@/lib/db/migrations/20260614-n4-curriculum";
import { n3N1CurriculumMigration } from "@/lib/db/migrations/20260614-n3-n1-curriculum";
import { placementMigration } from "@/lib/db/migrations/20260615-placement-and-flexible-path";
import { readingLabMigration } from "@/lib/db/migrations/20260615-reading-lab";
import { listeningLabMigration } from "@/lib/db/migrations/20260615-listening-lab";
import { outputLabMigration } from "@/lib/db/migrations/20260616-output-lab";
import { listeningLoopMigration } from "@/lib/db/migrations/20260714-listening-loop";

export interface Migration {
  id: string;
  statements: readonly string[];
}

export const migrations: Migration[] = [
  learningCoreMigration,
  dailyLoopMigration,
  n5CurriculumMigration,
  n4CurriculumMigration,
  n3N1CurriculumMigration,
  placementMigration,
  readingLabMigration,
  listeningLabMigration,
  outputLabMigration,
  listeningLoopMigration,
];

export const MIGRATION_LOCK_NAME = "nihongo_path_schema_migrations";

export async function runMigrations(pool: Pool): Promise<void> {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id VARCHAR(191) PRIMARY KEY,
    appliedAt DATETIME(3) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  const connection = await pool.getConnection();
  let operationFailed = false;
  let operationError: unknown;

  try {
    const [lockRows] = await connection.query<(RowDataPacket & { acquired: number })[]>(
      "SELECT GET_LOCK(?, 30) AS acquired",
      [MIGRATION_LOCK_NAME]
    );
    if (lockRows[0]?.acquired !== 1) {
      throw new Error("Could not acquire migration lock");
    }

    for (const migration of migrations) {
      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM schema_migrations WHERE id = ?",
        [migration.id]
      );
      if (rows.length > 0) continue;

      for (const statement of migration.statements) {
        await connection.query(statement);
      }

      await connection.execute(
        "INSERT INTO schema_migrations (id, appliedAt) VALUES (?, ?)",
        [migration.id, new Date()]
      );
    }
  } catch (error) {
    operationFailed = true;
    operationError = error;
  }

  let cleanupError: unknown;
  try {
    const [releaseRows] = await connection.query<(RowDataPacket & { released: number | null })[]>(
      "SELECT RELEASE_LOCK(?) AS released",
      [MIGRATION_LOCK_NAME]
    );
    if (releaseRows[0]?.released !== 1) {
      throw new Error("Could not release migration lock");
    }
  } catch (error) {
    cleanupError = error;
  }

  if (cleanupError === undefined) {
    try {
      connection.release();
    } catch (error) {
      cleanupError = error;
    }
  }

  if (cleanupError !== undefined) {
    try {
      connection.destroy();
    } catch {
      // Preserve the migration or lock-cleanup error that triggered destruction.
    }
  }

  if (operationFailed) throw operationError;
  if (cleanupError !== undefined) throw cleanupError;
}
