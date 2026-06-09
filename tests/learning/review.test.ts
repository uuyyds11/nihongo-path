import { describe, expect, it } from "vitest";
import type { ProgressRecord } from "@/lib/learning/types";
import { applyAnswerResult, isDueForReview } from "@/lib/learning/review";

const baseRecord: ProgressRecord = {
  userId: "local-user",
  itemType: "kana",
  itemId: "kana-a",
  status: "new",
  correctCount: 0,
  wrongCount: 0,
  lastReviewedAt: null,
  nextReviewAt: null,
};

describe("review rules", () => {
  it("adds an item to learning state when answered wrong", () => {
    const updated = applyAnswerResult(baseRecord, false, "2026-05-31");
    expect(updated.status).toBe("learning");
    expect(updated.wrongCount).toBe(1);
    expect(updated.nextReviewAt).toBe("2026-06-01");
  });

  it("marks an item familiar after two correct answers", () => {
    const updated = applyAnswerResult({ ...baseRecord, correctCount: 1 }, true, "2026-05-31");
    expect(updated.status).toBe("familiar");
    expect(updated.correctCount).toBe(2);
  });

  it("marks an item mastered after four correct answers", () => {
    const updated = applyAnswerResult({ ...baseRecord, correctCount: 3 }, true, "2026-05-31");
    expect(updated.status).toBe("mastered");
    expect(updated.correctCount).toBe(4);
  });

  it("detects items not reviewed for more than three days", () => {
    const due = isDueForReview({ ...baseRecord, lastReviewedAt: "2026-05-27" }, "2026-05-31");
    expect(due).toBe(true);
  });
});
