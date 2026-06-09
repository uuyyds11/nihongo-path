import { describe, expect, it } from "vitest";
import type { AnswerEvidence } from "@/lib/learning/core-types";
import { deriveReviewRating, evaluateAnswer } from "@/lib/learning/answer-evaluation";

const baseEvidence: AnswerEvidence = {
  isCorrect: true,
  evaluationSource: "server",
  responseTimeMs: 5000,
  usedHint: false,
  uncertain: false,
  questionDifficulty: 1,
  phase: "review",
};

const evidence = (overrides: Partial<AnswerEvidence>): AnswerEvidence => ({
  ...baseEvidence,
  ...overrides,
});

describe("evaluateAnswer", () => {
  it("matches accepted romanized answers after trimming and case normalization", () => {
    expect(evaluateAnswer({ accepted: ["shi"] }, " SHI ")).toEqual({
      isCorrect: true,
      normalizedAnswer: "shi",
    });
  });

  it("uses NFKC normalization and accepts direct kana answers", () => {
    expect(evaluateAnswer({ accepted: ["shi"] }, "ＳＨＩ")).toEqual({
      isCorrect: true,
      normalizedAnswer: "shi",
    });

    expect(evaluateAnswer({ accepted: ["し"] }, " し ")).toEqual({
      isCorrect: true,
      normalizedAnswer: "し",
    });
  });

  it("returns false and the normalized answer for wrong submissions", () => {
    expect(evaluateAnswer({ accepted: ["shi"] }, " su ")).toEqual({
      isCorrect: false,
      normalizedAnswer: "su",
    });
  });

  it("normalizes nullish submitted answers to an empty string without throwing", () => {
    expect(evaluateAnswer({ accepted: ["shi"] }, null)).toEqual({
      isCorrect: false,
      normalizedAnswer: "",
    });

    expect(evaluateAnswer({ accepted: ["shi"] }, undefined)).toEqual({
      isCorrect: false,
      normalizedAnswer: "",
    });
  });

  it("normalizes a submitted false boolean as the string false", () => {
    expect(evaluateAnswer({ accepted: ["false"] }, false)).toEqual({
      isCorrect: true,
      normalizedAnswer: "false",
    });
  });
});

describe("deriveReviewRating", () => {
  it("rates incorrect answers as again", () => {
    expect(deriveReviewRating(evidence({ isCorrect: false }))).toBe("again");
  });

  it("rates correct but uncertain answers as again", () => {
    expect(deriveReviewRating(evidence({ uncertain: true }))).toBe("again");
  });

  it("rates correct answers with hints or slow responses as hard", () => {
    expect(deriveReviewRating(evidence({ usedHint: true }))).toBe("hard");
    expect(deriveReviewRating(evidence({ responseTimeMs: 12001 }))).toBe("hard");
  });

  it("rates fast difficult review answers as easy", () => {
    expect(
      deriveReviewRating(
        evidence({
          responseTimeMs: 2499,
          questionDifficulty: 1.1,
          phase: "review",
        }),
      ),
    ).toBe("easy");
  });

  it("rates ordinary correct answers as good", () => {
    expect(deriveReviewRating(evidence({ responseTimeMs: 2500 }))).toBe("good");
  });

  it("applies the same rating rules for legacy client evidence", () => {
    expect(
      deriveReviewRating(
        evidence({
          evaluationSource: "legacy_client",
          responseTimeMs: 1000,
          questionDifficulty: 1.2,
        }),
      ),
    ).toBe("easy");

    expect(
      deriveReviewRating(
        evidence({
          evaluationSource: "legacy_client",
          isCorrect: false,
          responseTimeMs: 1000,
          questionDifficulty: 1.2,
        }),
      ),
    ).toBe("again");

    expect(
      deriveReviewRating(
        evidence({
          evaluationSource: "legacy_client",
          uncertain: true,
          responseTimeMs: 1000,
          questionDifficulty: 1.2,
        }),
      ),
    ).toBe("again");
  });
});
