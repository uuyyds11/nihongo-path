import { describe, expect, it } from "vitest";
import { applyKanaPracticeResult, emptyMistakeRecord } from "@/lib/learning/kana-mode-practice";
import { emptyKanaModeRecord } from "@/lib/learning/kana-srs";

describe("kana mode practice", () => {
  it("creates an active mistake record when an answer is wrong", () => {
    const result = applyKanaPracticeResult({
      progress: emptyKanaModeRecord("local-user", "kana-a", "listening"),
      mistake: undefined,
      isCorrect: false,
      direction: "audio_to_hiragana",
      today: "2026-06-01",
    });

    expect(result.progress.wrongCount).toBe(1);
    expect(result.mistake.active).toBe(1);
    expect(result.mistake.wrongCount).toBe(1);
    expect(result.mistake.lastWrongAt).toBe("2026-06-01");
  });

  it("marks an existing mistake inactive after a correct answer", () => {
    const mistake = emptyMistakeRecord("local-user", "kana-a", "kana_pair", "hiragana_to_katakana");
    const result = applyKanaPracticeResult({
      progress: emptyKanaModeRecord("local-user", "kana-a", "kana_pair"),
      mistake: { ...mistake, active: 1, wrongCount: 2, lastWrongAt: "2026-05-31" },
      isCorrect: true,
      direction: "hiragana_to_katakana",
      today: "2026-06-01",
    });

    expect(result.progress.correctCount).toBe(1);
    expect(result.mistake.active).toBe(0);
    expect(result.mistake.lastCorrectAt).toBe("2026-06-01");
  });
});
