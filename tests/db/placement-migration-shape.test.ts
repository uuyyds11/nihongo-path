import { describe, expect, it } from "vitest";
import { placementMigration } from "@/lib/db/migrations/20260615-placement-and-flexible-path";

describe("placement migration", () => {
  it("creates placement and route tables with idempotency constraints", () => {
    const sql = placementMigration.statements.join("\n");

    expect(placementMigration.id).toBe(
      "20260615_placement_and_flexible_path",
    );
    for (const table of [
      "placement_attempts",
      "placement_answers",
      "user_learning_preferences",
      "route_confirmations",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
    expect(sql).toContain("idempotencyKey VARCHAR(191) NOT NULL UNIQUE");
    expect(sql).toContain("placement_active_user_status_idx");
  });
});
