import { describe, expect, it } from "vitest";
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";
import { MIGRATION_LOCK_NAME } from "@/lib/db/migrations";

describe("learning core migration", () => {
  it("has a stable id and creates all phase-one tables", () => {
    expect(learningCoreMigration.id).toBe("20260605_learning_core");

    const sql = learningCoreMigration.statements.join("\n");
    for (const table of [
      "courses",
      "topics",
      "knowledge_items",
      "question_templates",
      "memory_states",
      "mastery_states",
      "answer_events",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }

    expect(sql).toContain("evaluationSource VARCHAR(32) NOT NULL");
    expect(sql).toContain("resultJson JSON NOT NULL");
  });

  it("uses the stable advisory lock name", () => {
    expect(MIGRATION_LOCK_NAME).toBe("nihongo_path_schema_migrations");
  });
});
