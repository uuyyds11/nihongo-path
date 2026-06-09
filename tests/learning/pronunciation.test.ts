import { describe, expect, it } from "vitest";
import { applyPronunciationSelfRating, emptyPronunciationRecord } from "@/lib/learning/pronunciation";

describe("pronunciation progress", () => {
  it("creates an empty pronunciation record", () => {
    expect(emptyPronunciationRecord("local-user", "kana-a", "2026-05-31")).toEqual({
      id: "local-user-pronunciation-kana-a",
      userId: "local-user",
      itemId: "kana-a",
      status: "needs_practice",
      practiceCount: 0,
      lastPracticedAt: "2026-05-31",
      lastSelfRating: "needs_practice",
    });
  });

  it("marks a kana as steady and increments practice count", () => {
    const record = emptyPronunciationRecord("local-user", "kana-a", "2026-05-31");
    const next = applyPronunciationSelfRating(record, "steady", "2026-06-01");

    expect(next.status).toBe("steady");
    expect(next.lastSelfRating).toBe("steady");
    expect(next.practiceCount).toBe(1);
    expect(next.lastPracticedAt).toBe("2026-06-01");
  });

  it("marks a kana as needing practice and increments practice count", () => {
    const record = emptyPronunciationRecord("local-user", "kana-a", "2026-05-31");
    const next = applyPronunciationSelfRating(record, "needs_practice", "2026-06-01");

    expect(next.status).toBe("needs_practice");
    expect(next.lastSelfRating).toBe("needs_practice");
    expect(next.practiceCount).toBe(1);
    expect(next.lastPracticedAt).toBe("2026-06-01");
  });
});
