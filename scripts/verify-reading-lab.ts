import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import { loadLocalEnv } from "./load-local-env";

loadLocalEnv();

async function main() {
  const db = await getDb();
  const [tableRows] = await db.query<(RowDataPacket & { tableName: string })[]>(
    `SELECT TABLE_NAME AS tableName
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('reading_documents', 'reader_saved_items')
     ORDER BY TABLE_NAME`,
  );
  const [topicRows] = await db.execute<RowDataPacket[]>(
    "SELECT id FROM topics WHERE id = 'topic-reader-personal' LIMIT 1",
  );
  const tables = tableRows.map((row) => String(row.tableName));
  if (!tables.includes("reading_documents") || !tables.includes("reader_saved_items")) {
    throw new Error("Reading lab tables are missing.");
  }
  if (!topicRows[0]) throw new Error("Personal reading topic is missing.");
  console.log(JSON.stringify({
    migration: "20260615_reading_lab",
    tables,
    personalTopic: "topic-reader-personal",
  }, null, 2));
  await db.end();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
