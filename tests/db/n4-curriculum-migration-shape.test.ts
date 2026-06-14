import { describe, expect, it } from "vitest";
import { n4CurriculumMigration } from "@/lib/db/migrations/20260614-n4-curriculum";

describe("N4 curriculum migration", () => {
  it("registers the N4 curriculum seed boundary", () => {
    expect(n4CurriculumMigration.id).toBe("20260614-n4-curriculum");
    expect(n4CurriculumMigration.statements).toContain(
      "SELECT 1 /* N4 curriculum content is seeded by seedDatabase */",
    );
  });
});
