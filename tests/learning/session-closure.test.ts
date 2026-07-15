import { describe, expect, it } from "vitest";
import { buildSessionClosure } from "@/lib/learning/session-closure";
import type { SessionSummaryRecord } from "@/lib/learning/core-types";

function summary(overrides: Partial<SessionSummaryRecord> = {}): SessionSummaryRecord {
  return {
    completedTaskCount: 6,
    correctCount: 5,
    incorrectCount: 1,
    practicedItemIds: ["kana-a", "kana-i"],
    weakItemIds: ["kana-i"],
    retryTaskCount: 1,
    nextAction: "明天继续复习薄弱项。",
    ...overrides,
  };
}

describe("buildSessionClosure", () => {
  it("recommends review first when accuracy is low", () => {
    const closure = buildSessionClosure(
      summary({ correctCount: 2, incorrectCount: 4 }),
      15,
    );

    expect(closure.tone).toBe("review_first");
    expect(closure.primaryAction.href).toBe("/review");
  });

  it("encourages continuing when the round is stable", () => {
    const closure = buildSessionClosure(
      summary({ correctCount: 6, incorrectCount: 0, weakItemIds: [] }),
      15,
    );

    expect(closure.tone).toBe("steady");
    expect(closure.primaryAction.href).toBe("/");
  });

  it("uses a light message for a ten minute goal", () => {
    const closure = buildSessionClosure(summary(), 10);

    expect(closure.modeLabel).toBe("轻量保持");
    expect(closure.headline).toContain("保持住");
  });

  it("handles an empty completed round without harsh scoring", () => {
    const closure = buildSessionClosure(
      summary({ completedTaskCount: 0, correctCount: 0, incorrectCount: 0 }),
      10,
    );

    expect(closure.accuracy).toBe(0);
    expect(closure.headline).toContain("打开学习");
  });
});
