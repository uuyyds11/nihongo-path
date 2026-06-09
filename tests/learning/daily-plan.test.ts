import { describe, expect, it } from "vitest";
import { buildDailyPlan } from "@/lib/learning/daily-plan";

describe("buildDailyPlan", () => {
  it("creates a real kana foundation route for a beginner", () => {
    const plan = buildDailyPlan({
      stageCode: "kana",
      completedKanaCount: 0,
      dueReviewCount: 0,
      phase: "basic",
      newItemIds: ["kana-a", "kana-i", "kana-u", "kana-e", "kana-o"],
      dueItemIds: [],
    }, "2026-06-01");

    expect(plan.stageCode).toBe("kana");
    expect(plan.tasks.map((task) => task.mode)).toEqual(["summary", "recognition", "listening", "kana_pair", "pronunciation", "summary"]);
    expect(plan.tasks[1].targetItemIds).toEqual(["kana-a", "kana-i", "kana-u", "kana-e", "kana-o"]);
    expect(plan.tasks[2].title).toContain("听音");
  });

  it("puts due review before new learning", () => {
    const plan = buildDailyPlan({
      stageCode: "kana",
      completedKanaCount: 0,
      dueReviewCount: 2,
      phase: "basic",
      newItemIds: ["kana-ka", "kana-ki"],
      dueItemIds: ["kana-a", "kana-i"],
    }, "2026-06-01");

    expect(plan.tasks[0].id).toBe("review-due");
    expect(plan.tasks[0].targetItemIds).toEqual(["kana-a", "kana-i"]);
  });

  it("shifts toward N5 after kana is complete", () => {
    const plan = buildDailyPlan({ stageCode: "n5", completedKanaCount: 71, dueReviewCount: 3 });

    expect(plan.stageCode).toBe("n5");
    expect(plan.tasks.some((task) => task.title.includes("N5 高频词汇"))).toBe(true);
    expect(plan.tasks.some((task) => task.title.includes("语法"))).toBe(true);
  });
});
