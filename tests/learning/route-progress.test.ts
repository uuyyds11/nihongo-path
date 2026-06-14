import { describe, expect, it } from "vitest";
import {
  buildEvidenceBackedRoute,
  calculateStudyStreak,
} from "@/lib/learning/route-progress";

describe("route progress", () => {
  it("counts a streak ending today or yesterday and ignores duplicate dates", () => {
    expect(
      calculateStudyStreak(
        ["2026-06-11", "2026-06-10", "2026-06-10", "2026-06-09"],
        "2026-06-11",
      ),
    ).toBe(3);
    expect(calculateStudyStreak(["2026-06-10", "2026-06-09"], "2026-06-11")).toBe(2);
    expect(calculateStudyStreak(["2026-06-09"], "2026-06-11")).toBe(0);
  });

  it("selects the earliest incomplete topic after kana", () => {
    const route = buildEvidenceBackedRoute({
      kanaCompletedCount: 71,
      kanaTotalCount: 71,
      kanaComplete: true,
      topics: [
        {
          courseCode: "n5",
          code: "greetings",
          title: "问候",
          description: "自我介绍",
          orderIndex: 1,
          itemCount: 10,
          startedItemCount: 10,
          completedItemCount: 10,
        },
        {
          courseCode: "n5",
          code: "numbers-time",
          title: "数字与时间",
          description: "时间表达",
          orderIndex: 2,
          itemCount: 8,
          startedItemCount: 3,
          completedItemCount: 2,
        },
      ],
    });

    expect(route.find((stage) => stage.code === "greetings")?.state).toBe("completed");
    expect(route.find((stage) => stage.code === "numbers-time")).toMatchObject({
      state: "current",
      progressPercent: 25,
    });
    expect(route.find((stage) => stage.code === "n3")?.state).toBe("locked");
  });

  it("renders real N4 topics after N5 evidence", () => {
    const route = buildEvidenceBackedRoute({
      kanaCompletedCount: 71,
      kanaTotalCount: 71,
      kanaComplete: true,
      topics: [
        ...["greetings", "numbers-time", "family-daily-life"].map((code, index) => ({
          courseCode: "n5" as const,
          code,
          title: code,
          description: code,
          orderIndex: index + 1,
          itemCount: 10,
          startedItemCount: 10,
          completedItemCount: 10,
        })),
        {
          courseCode: "n4",
          code: "n4-verb-forms",
          title: "动词变化与动作连接",
          description: "动词变化基础",
          orderIndex: 1,
          itemCount: 12,
          startedItemCount: 0,
          completedItemCount: 0,
        },
        {
          courseCode: "n4",
          code: "n4-experiences-plans",
          title: "经历、想法与计划",
          description: "谈论经历和计划",
          orderIndex: 2,
          itemCount: 11,
          startedItemCount: 0,
          completedItemCount: 0,
        },
      ],
    });

    expect(route.find((stage) => stage.code === "n4-verb-forms")).toMatchObject({
      state: "current",
      href: "/library/n4-verb-forms",
    });
    expect(route.find((stage) => stage.code === "n4-experiences-plans")).toMatchObject({
      state: "locked",
      description: "完成前一主题后解锁",
    });
  });
});
