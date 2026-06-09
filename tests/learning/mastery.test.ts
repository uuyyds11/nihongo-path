import { describe, expect, it } from "vitest";
import type { MasteryEvidence, MasteryStateRecord } from "@/lib/learning/core-types";
import {
  applyAnswerToMastery,
  calculateMasteryScore,
  deriveMasteryLevel,
} from "@/lib/learning/mastery";

const evidence = (overrides: Partial<MasteryEvidence>): MasteryEvidence => ({
  totalAttempts: 0,
  correctAttempts: 0,
  distinctQuestionTypes: 0,
  delayedCorrectReviews: 0,
  currentRetention: 0,
  lastAttemptAt: null,
  ...overrides,
});

const state = (overrides: Partial<MasteryStateRecord>): MasteryStateRecord => ({
  userId: "user-1",
  knowledgeItemId: "kana-a",
  level: "not_started",
  score: 0,
  totalAttempts: 0,
  correctAttempts: 0,
  distinctQuestionTypes: 0,
  delayedCorrectReviews: 0,
  currentRetention: 0,
  lastAttemptAt: null,
  ...overrides,
});

describe("calculateMasteryScore", () => {
  it("combines accuracy, question type breadth, delayed review evidence, and retention", () => {
    expect(
      calculateMasteryScore(
        evidence({
          totalAttempts: 4,
          correctAttempts: 3,
          distinctQuestionTypes: 1,
          delayedCorrectReviews: 2,
          currentRetention: 0.8,
        }),
      ),
    ).toBeCloseTo(0.6908, 4);
  });

  it("caps breadth at two types, delayed reviews at three, and clamps the score to 0..1", () => {
    expect(
      calculateMasteryScore(
        evidence({
          totalAttempts: 4,
          correctAttempts: 5,
          distinctQuestionTypes: 5,
          delayedCorrectReviews: 9,
          currentRetention: 1.4,
        }),
      ),
    ).toBe(1);
  });
});

describe("deriveMasteryLevel", () => {
  it("moves not_started to learning after the first attempt", () => {
    expect(deriveMasteryLevel(evidence({ totalAttempts: 1 }), "not_started")).toBe("learning");
  });

  it("keeps not_started before any attempt", () => {
    expect(deriveMasteryLevel(evidence({ totalAttempts: 0 }), "not_started")).toBe("not_started");
  });

  it("moves learning to familiar at score >= 0.55 with at least 3 attempts", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 3,
          correctAttempts: 2,
          distinctQuestionTypes: 1,
          delayedCorrectReviews: 1,
          currentRetention: 0.8,
        }),
        "learning",
      ),
    ).toBe("familiar");
  });

  it("does not move learning to familiar before 3 attempts even when the score is high", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 2,
          correctAttempts: 2,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 3,
          currentRetention: 1,
        }),
        "learning",
      ),
    ).toBe("learning");
  });

  it("moves familiar to proficient with score >= 0.72, two question types, and one delayed correct review", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 4,
          correctAttempts: 3,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 1,
          currentRetention: 0.8,
        }),
        "familiar",
      ),
    ).toBe("proficient");
  });

  it("does not move familiar to proficient without delayed correct review evidence", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 4,
          correctAttempts: 4,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 0,
          currentRetention: 1,
        }),
        "familiar",
      ),
    ).toBe("familiar");
  });

  it("moves proficient to mastered with score >= 0.85, two question types, three delayed correct reviews, and retention >= 0.85", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 6,
          correctAttempts: 6,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 3,
          currentRetention: 0.85,
        }),
        "proficient",
      ),
    ).toBe("mastered");
  });

  it("does not move proficient to mastered when retention is below 0.85 even if score is high", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 6,
          correctAttempts: 6,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 3,
          currentRetention: 0.84,
        }),
        "proficient",
      ),
    ).toBe("proficient");
  });

  it("regresses levels above learning to learning when retention drops below 0.45", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 8,
          correctAttempts: 8,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 3,
          currentRetention: 0.44,
        }),
        "mastered",
      ),
    ).toBe("learning");
  });

  it("regresses levels above learning to learning after two consecutive failures", () => {
    expect(
      deriveMasteryLevel(
        {
          ...evidence({
            totalAttempts: 8,
            correctAttempts: 6,
            distinctQuestionTypes: 2,
            delayedCorrectReviews: 2,
            currentRetention: 0.9,
          }),
          consecutiveFailures: 2,
        },
        "proficient",
      ),
    ).toBe("learning");
  });

  it("does not skip levels on a single derivation", () => {
    expect(
      deriveMasteryLevel(
        evidence({
          totalAttempts: 6,
          correctAttempts: 6,
          distinctQuestionTypes: 2,
          delayedCorrectReviews: 3,
          currentRetention: 1,
        }),
        "not_started",
      ),
    ).toBe("learning");
  });
});

describe("applyAnswerToMastery", () => {
  it("updates attempts, correctness, review evidence, retention, timestamp, score, and derived level", () => {
    const next = applyAnswerToMastery(
      state({
        level: "familiar",
        score: 0.5,
        totalAttempts: 3,
        correctAttempts: 2,
        distinctQuestionTypes: 1,
      }),
      {
        questionType: "typed_recall",
        phase: "review",
        isCorrect: true,
        occurredAt: "2026-06-07T01:00:00.000Z",
      },
      0.8,
    );

    expect(next).toMatchObject({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      level: "proficient",
      totalAttempts: 4,
      correctAttempts: 3,
      distinctQuestionTypes: 2,
      delayedCorrectReviews: 1,
      currentRetention: 0.8,
      lastAttemptAt: "2026-06-07T01:00:00.000Z",
    });
    expect(next.score).toBeCloseTo(0.7242, 4);
  });

  it("increments conservative question breadth only for correct non-migration attempts and caps it at two", () => {
    const afterMigration = applyAnswerToMastery(
      state({
        level: "learning",
        totalAttempts: 1,
        correctAttempts: 1,
        distinctQuestionTypes: 1,
      }),
      {
        questionType: "typed_recall",
        phase: "migration",
        isCorrect: true,
        occurredAt: "2026-06-07T01:00:00.000Z",
      },
      0.9,
    );
    const afterPractice = applyAnswerToMastery(
      afterMigration,
      {
        questionType: "typed_recall",
        phase: "free_practice",
        isCorrect: false,
        occurredAt: "2026-06-07T01:05:00.000Z",
      },
      0.9,
    );
    const afterSecondPractice = applyAnswerToMastery(
      afterPractice,
      {
        questionType: "multiple_choice",
        phase: "lesson",
        isCorrect: true,
        occurredAt: "2026-06-07T01:10:00.000Z",
      },
      0.9,
    );
    const afterCappedPractice = applyAnswerToMastery(
      afterSecondPractice,
      {
        questionType: "kana_spelling",
        phase: "review",
        isCorrect: true,
        occurredAt: "2026-06-07T01:15:00.000Z",
      },
      0.9,
    );

    expect(afterMigration.distinctQuestionTypes).toBe(1);
    expect(afterPractice.distinctQuestionTypes).toBe(1);
    expect(afterSecondPractice.distinctQuestionTypes).toBe(2);
    expect(afterCappedPractice.distinctQuestionTypes).toBe(2);
  });

  it("uses answer event consecutive failure metadata for regression without persisting a failure counter", () => {
    const next = applyAnswerToMastery(
      state({
        level: "proficient",
        totalAttempts: 5,
        correctAttempts: 4,
        distinctQuestionTypes: 2,
        delayedCorrectReviews: 2,
        currentRetention: 0.9,
      }),
      {
        questionType: "kanji_reading",
        phase: "review",
        isCorrect: false,
        occurredAt: "2026-06-07T02:00:00.000Z",
        consecutiveFailures: 2,
      },
      0.9,
    );

    expect(next.level).toBe("learning");
    expect(next.totalAttempts).toBe(6);
    expect(next.correctAttempts).toBe(4);
    expect(Object.prototype.hasOwnProperty.call(next, "consecutiveFailures")).toBe(false);
  });
});
