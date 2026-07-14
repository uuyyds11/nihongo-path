import { describe, expect, it } from "vitest";
import { listeningLoopMigration } from "@/lib/db/migrations/20260714-listening-loop";

describe("listening loop migration", () => {
  it("为听力进度增加可恢复的八阶闭环状态", () => {
    const sql = listeningLoopMigration.statements.join("\n");

    expect(sql).toContain("ADD COLUMN loopStatus");
    expect(sql).toContain("ADD COLUMN loopStage");
    expect(sql).toContain("ADD COLUMN loopPhase");
    expect(sql).toContain("ADD COLUMN currentSentenceIndex");
    expect(sql).toContain("ADD COLUMN nextLoopReviewAt");
    expect(sql).toContain("listening_progress_loop_priority_idx");
  });

  it("保存阶段完成历史和闭环幂等键", () => {
    const sql = listeningLoopMigration.statements.join("\n");

    expect(sql).toContain(
      "CREATE TABLE IF NOT EXISTS listening_loop_stage_completions",
    );
    expect(sql).toContain("listening_loop_stage_unique");
    expect(sql).toContain(
      "CREATE TABLE IF NOT EXISTS listening_loop_event_keys",
    );
  });
});
