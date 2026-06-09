import { getDb } from "@/lib/db/pool";
import { migrateKanaProgress } from "@/lib/db/migrations/migrate-kana-progress";

const pool = await getDb();

try {
  const result = await migrateKanaProgress(pool, "local-user", new Date());
  console.log(JSON.stringify(result, null, 2));
} finally {
  await pool.end();
}
