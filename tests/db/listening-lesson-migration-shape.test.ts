import { describe, expect, it } from "vitest";
import { migrations } from "@/lib/db/migrations";

describe("listening lesson progress migration", () => {
  it("creates one shared progress row per user and lesson", () => {
    const migration = migrations.find((item) => item.id === "20260714_listening_lesson_progress");
    const sql = migration?.statements.join("\n") ?? "";

    expect(sql).toContain("CREATE TABLE IF NOT EXISTS listening_lesson_progress");
    expect(sql).toContain("PRIMARY KEY (userId, knowledgeItemId)");
    expect(sql).toContain("currentStage VARCHAR(32) NOT NULL");
    expect(sql).toContain("currentPhraseIndex INT NOT NULL DEFAULT 0");
    expect(sql).toContain("stageStateJson JSON NOT NULL");
    expect(sql).toContain("completedAt DATETIME(3)");
  });
});
