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
          code: "greetings",
          title: "问候",
          description: "自我介绍",
          orderIndex: 1,
          itemCount: 10,
          startedItemCount: 10,
          completedItemCount: 10,
        },
        {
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
    expect(route.find((stage) => stage.code === "n4")?.state).toBe("locked");
  });
});

