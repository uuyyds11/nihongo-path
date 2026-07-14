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
    expect(plan.tasks.map((item) => item.mode)).toEqual([
      "summary",
      "recognition",
      "listening",
      "kana_pair",
      "pronunciation",
      "summary",
    ]);
    expect(plan.tasks[1].targetItemIds).toEqual([
      "kana-a",
      "kana-i",
      "kana-u",
      "kana-e",
      "kana-o",
    ]);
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

  it("shifts toward an input and output loop after kana is complete", () => {
    const plan = buildDailyPlan({
      stageCode: "n5",
      completedKanaCount: 71,
      dueReviewCount: 3,
    });

    expect(plan.stageCode).toBe("n5");
    expect(plan.tasks.some((item) => item.href === "/reading")).toBe(true);
    expect(plan.tasks.some((item) => item.href === "/listening")).toBe(true);
    expect(plan.tasks.some((item) => item.href === "/output")).toBe(true);
  });

  it("keeps the selected advanced stage in the daily plan", () => {
    const plan = buildDailyPlan({
      stageCode: "n2",
      completedKanaCount: 71,
      dueReviewCount: 1,
    });

    expect(plan.stageCode).toBe("n2");
    expect(plan.phase).toBe("n2");
    expect(plan.tasks[1].title).toContain("N2");
  });

  it("把进行中的听力闭环放在普通复习之前", () => {
    const plan = buildDailyPlan({
      stageCode: "n5",
      completedKanaCount: 71,
      dueReviewCount: 3,
      priorityListening: {
        knowledgeItemId: "listening-test",
        title: "早晨的行动",
        stageLabel: "D4",
        phaseLabel: "跟读",
      },
    });

    expect(plan.tasks[0]).toMatchObject({
      id: "listening-loop-listening-test",
      title: "继续 早晨的行动",
      href: "/listening/listening-test",
    });
    expect(plan.tasks[1].id).toBe("review-due");
  });
});
