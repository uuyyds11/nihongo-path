import { describe, expect, it } from "vitest";
import {
  applyKanaModeAnswer,
  basicKanaIds,
  getKanaPhase,
  isKanaModeMastered,
  isKanaPhaseComplete,
  voicedKanaIds,
} from "@/lib/learning/kana-srs";
import type { KanaModeProgressRecord } from "@/lib/learning/types";

const baseRecord: KanaModeProgressRecord = {
  id: "local-user-kana-a-recognition",
  userId: "local-user",
  itemId: "kana-a",
  mode: "recognition",
  status: "new",
  srsLevel: 0,
  correctCount: 0,
  wrongCount: 0,
  streak: 0,
  lastPracticedAt: null,
  nextReviewAt: null,
};

describe("kana mode SRS", () => {
  it("promotes a mode record through mastered after four consecutive correct answers", () => {
    const day = "2026-06-01";
    const first = applyKanaModeAnswer(baseRecord, true, day);
    const second = applyKanaModeAnswer(first, true, day);
    const third = applyKanaModeAnswer(second, true, day);
    const fourth = applyKanaModeAnswer(third, true, day);

    expect(first.status).toBe("learning");
    expect(second.status).toBe("familiar");
    expect(third.status).toBe("steady");
    expect(fourth.status).toBe("mastered");
    expect(fourth.srsLevel).toBe(4);
    expect(fourth.nextReviewAt).toBe("2026-06-15");
    expect(isKanaModeMastered(fourth)).toBe(true);
  });

  it("resets streak and moves a wrong answer back to learning", () => {
    const updated = applyKanaModeAnswer(
      { ...baseRecord, status: "steady", srsLevel: 3, streak: 3, correctCount: 3 },
      false,
      "2026-06-01"
    );

    expect(updated.status).toBe("learning");
    expect(updated.streak).toBe(0);
    expect(updated.wrongCount).toBe(1);
    expect(updated.nextReviewAt).toBe("2026-06-02");
  });
});

describe("kana phases", () => {
  it("keeps basic and voiced kana in separate phases", () => {
    expect(getKanaPhase("kana-a")).toBe("basic");
    expect(getKanaPhase("kana-ga")).toBe("voiced");
    expect(basicKanaIds).toHaveLength(46);
    expect(voicedKanaIds).toHaveLength(25);
  });

  it("requires every item in a phase to be mastered in recognition, listening, and kana pair modes", () => {
    const records: KanaModeProgressRecord[] = basicKanaIds.flatMap((itemId) =>
      (["recognition", "listening", "kana_pair"] as const).map((mode) => ({
        ...baseRecord,
        id: `local-user-${itemId}-${mode}`,
        itemId,
        mode,
        status: "mastered",
        srsLevel: 4,
        streak: 4,
      }))
    );

    expect(isKanaPhaseComplete("basic", records, new Map())).toBe(false);

    const pronunciation = new Map(
      basicKanaIds.map((itemId) => [
        itemId,
        {
          id: `local-user-${itemId}`,
          userId: "local-user",
          itemId,
          status: "steady" as const,
          practiceCount: 2,
          lastPracticedAt: "2026-06-01",
          lastSelfRating: "steady" as const,
        },
      ])
    );

    expect(isKanaPhaseComplete("basic", records, pronunciation)).toBe(true);
  });
});
