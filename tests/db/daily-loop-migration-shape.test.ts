import { describe, expect, it } from "vitest";
import { dailyLoopMigration } from "@/lib/db/migrations/20260610-daily-loop";
import { migrations } from "@/lib/db/migrations";

describe("daily loop migration", () => {
  it("registers after the learning core migration", () => {
    expect(migrations.map((migration) => migration.id)).toEqual([
      "20260605_learning_core",
      "20260610_daily_loop",
      "20260611_n5_curriculum",
      "20260614-n4-curriculum",
      "20260614-n3-n1-curriculum",
      "20260615_placement_and_flexible_path",
      "20260615_reading_lab",
      "20260615_listening_lab",
    ]);
  });

  it("creates the Phase 2 session tables and core uniqueness constraints", () => {
    const sql = dailyLoopMigration.statements.join("\n");

    expect(dailyLoopMigration.id).toBe("20260610_daily_loop");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS daily_goals");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS study_sessions");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS session_tasks");
    expect(sql).toContain("UNIQUE KEY study_sessions_user_date_unique (userId, `date`)");
    expect(sql).toContain("UNIQUE KEY session_tasks_session_order_unique (sessionId, orderIndex)");
    expect(sql).toContain("KEY session_tasks_session_status_idx (sessionId, status, orderIndex)");
  });
});
