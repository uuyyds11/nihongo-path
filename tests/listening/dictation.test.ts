import { describe, expect, it } from "vitest";
import {
  calculateLevenshteinDistance,
  evaluateDictation,
  normalizeJapaneseDictation,
} from "@/lib/listening/dictation";

describe("Japanese dictation scoring", () => {
  it("normalizes width, punctuation, spacing, and katakana", () => {
    expect(normalizeJapaneseDictation(" コーヒー、です。 ")).toBe(
      "こーひーです",
    );
    expect(normalizeJapaneseDictation("ﾃｽﾄ です")).toBe("てすとです");
  });

  it("calculates Unicode-aware edit distance", () => {
    expect(calculateLevenshteinDistance("きょう", "きょ")).toBe(1);
    expect(calculateLevenshteinDistance("学校", "学交")).toBe(1);
  });

  it("returns stable, partial, and retry feedback bands", () => {
    expect(evaluateDictation("今日は学校へ行きます。", "今日は学校へ行きます").rating).toBe(
      "steady",
    );
    expect(evaluateDictation("今日は学校へ行きます。", "今日学校行きます").rating).toBe(
      "partial",
    );
    expect(evaluateDictation("今日は学校へ行きます。", "明日は休みです").rating).toBe(
      "retry",
    );
  });
});
