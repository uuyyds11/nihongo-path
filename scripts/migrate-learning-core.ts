import { getDb } from "@/lib/db/pool";
import { migrateKanaProgress } from "@/lib/db/migrations/migrate-kana-progress";
import { loadLocalEnv } from "./load-local-env";

loadLocalEnv();

async function main() {
  const pool = await getDb();

  try {
    const result = await migrateKanaProgress(pool, "local-user", new Date());
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
