import { describe, expect, it } from "vitest";
import { listeningLabMigration } from "@/lib/db/migrations/20260615-listening-lab";
import { migrations } from "@/lib/db/migrations";

describe("listening lab migration", () => {
  it("creates progress and idempotency tables", () => {
    const sql = listeningLabMigration.statements.join("\n");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS listening_progress");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS listening_event_keys");
    expect(sql).toContain("dictationBestScore DECIMAL(6,4)");
    expect(sql).toContain("PRIMARY KEY (userId, knowledgeItemId)");
    expect(sql).toContain("idempotencyKey VARCHAR(191) PRIMARY KEY");
  });

  it("is registered after the reading lab migration", () => {
    const listeningIndex = migrations.findIndex(
      (migration) => migration.id === "20260615_listening_lab",
    );
    expect(migrations[listeningIndex - 1]?.id).toBe("20260615_reading_lab");
  });
});
