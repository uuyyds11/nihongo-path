import { NextResponse } from "next/server";
import { execute } from "@/lib/db/client";

const localUserId = "local-user";

export async function POST() {
  const date = new Date().toISOString().slice(0, 10);
  await execute(`
    INSERT INTO daily_plans (id, userId, \`date\`, stageCode, status)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE status = VALUES(status)
  `, [`${localUserId}-${date}`, localUserId, date, "kana", "completed"]);

  return NextResponse.json({ status: "completed", date });
}
