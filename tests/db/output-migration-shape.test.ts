import { describe, expect, it } from "vitest";
import { outputLabMigration } from "@/lib/db/migrations/20260616-output-lab";
import { migrations } from "@/lib/db/migrations";

describe("output lab migration", () => {
  it("creates progress and idempotency tables", () => {
    const sql = outputLabMigration.statements.join("\n");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS output_progress");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS output_event_keys");
    expect(sql).toContain("lastSubmission TEXT");
    expect(sql).toContain("PRIMARY KEY (userId, taskId)");
    expect(sql).toContain("idempotencyKey VARCHAR(191) PRIMARY KEY");
  });

  it("is registered after the listening lab migration", () => {
    expect(migrations.at(-1)?.id).toBe("20260616_output_lab");
  });
});
