import { describe, expect, it } from "vitest";
import {
  selectNextAcrossSkills,
  selectNextPlacementQuestion,
} from "@/lib/placement/question-selector";
import type {
  PlacementAnswerRecord,
  PlacementQuestion,
  PlacementSkill,
} from "@/lib/placement/types";

function question(
  id: string,
  level: PlacementQuestion["level"],
  skill: PlacementSkill,
  difficulty: number,
): PlacementQuestion {
  return {
    questionTemplateId: id,
    knowledgeItemId: `${id}-item`,
    level,
    skill,
    difficulty,
    prompt: { text: id },
    answer: { accepted: [id] },
  };
}

function answer(
  id: string,
  level: PlacementAnswerRecord["level"],
  skill: PlacementSkill,
  isCorrect: boolean,
  uncertain = false,
): PlacementAnswerRecord {
  return {
    id: `answer-${id}`,
    attemptId: "attempt-1",
    userId: "user-1",
    questionTemplateId: id,
    knowledgeItemId: `${id}-item`,
    level,
    skill,
    difficulty: 1,
    isCorrect,
    uncertain,
    responseTimeMs: 900,
    answer: {},
    occurredAt: "2026-06-15T10:00:00.000Z",
    idempotencyKey: `key-${id}`,
  };
}

describe("placement question selection", () => {
  const grammarQuestions = [
    question("n5-g", "n5", "grammar", 1),
    question("n4-g", "n4", "grammar", 2),
    question("n3-g", "n3", "grammar", 3),
  ];

  it("moves upward after a correct answer", () => {
    expect(
      selectNextPlacementQuestion(grammarQuestions, [
        answer("n5-g", "n5", "grammar", true),
      ])?.level,
    ).toBe("n4");
  });

  it("stops a skill after two consecutive failures", () => {
    expect(
      selectNextPlacementQuestion(grammarQuestions, [
        answer("n5-g", "n5", "grammar", false),
        answer("n4-g", "n4", "grammar", false),
      ]),
    ).toBeNull();
  });

  it("rotates through skills before returning to a practiced skill", () => {
    const questions = [
      question("kana-1", "kana", "kana", 1),
      question("vocab-1", "n5", "vocabulary", 1),
      question("grammar-1", "n5", "grammar", 1),
    ];

    expect(
      selectNextAcrossSkills(questions, [
        answer("kana-1", "kana", "kana", true),
      ])?.skill,
    ).toBe("vocabulary");
  });

  it("stops the whole assessment at 25 answers", () => {
    const answers = Array.from({ length: 25 }, (_, index) =>
      answer(`answered-${index}`, "n5", "vocabulary", true),
    );

    expect(selectNextAcrossSkills(grammarQuestions, answers)).toBeNull();
  });
});
