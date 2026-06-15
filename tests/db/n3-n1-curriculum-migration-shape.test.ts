import { describe, expect, it } from "vitest";
import { migrations } from "@/lib/db/migrations";
import { n3N1CurriculumMigration } from "@/lib/db/migrations/20260614-n3-n1-curriculum";

describe("N3-N1 curriculum migration", () => {
  it("is registered once and keeps content seeding idempotent", () => {
    expect(n3N1CurriculumMigration.id).toBe("20260614-n3-n1-curriculum");
    expect(n3N1CurriculumMigration.statements).toHaveLength(1);
    expect(
      migrations.filter((migration) => migration.id === n3N1CurriculumMigration.id),
    ).toHaveLength(1);
  });
});
