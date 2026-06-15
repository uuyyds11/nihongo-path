import { describe, expect, it } from "vitest";
import { n5CurriculumMigration } from "@/lib/db/migrations/20260611-n5-curriculum";
import { migrations } from "@/lib/db/migrations";

describe("n5 curriculum migration", () => {
  it("registers after the daily loop migration", () => {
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

  it("creates ordered lessons, explanations, and confusion links", () => {
    const sql = n5CurriculumMigration.statements.join("\n");

    expect(sql).toContain("CREATE TABLE IF NOT EXISTS lesson_units");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS lesson_unit_items");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS explanations");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS confusion_links");
    expect(sql).toContain("UNIQUE KEY lesson_units_topic_code_unique (topicId, code)");
    expect(sql).toContain("UNIQUE KEY lesson_unit_items_order_unique (lessonUnitId, orderIndex)");
    expect(sql).toContain(
      "UNIQUE KEY confusion_links_pair_unique (sourceKnowledgeItemId, targetKnowledgeItemId)",
    );
  });
});
