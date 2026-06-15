import { describe, expect, it } from "vitest";
import {
  recommendPlacement,
  summarizePlacementSkills,
} from "@/lib/placement/recommendation";
import type { PlacementAnswerRecord } from "@/lib/placement/types";

function answer(
  id: string,
  skill: PlacementAnswerRecord["skill"],
  level: PlacementAnswerRecord["level"],
  isCorrect: boolean,
): PlacementAnswerRecord {
  return {
    id,
    attemptId: "attempt-1",
    userId: "user-1",
    questionTemplateId: id,
    knowledgeItemId: `${id}-item`,
    level,
    skill,
    difficulty: 1,
    isCorrect,
    uncertain: false,
    responseTimeMs: 800,
    answer: {},
    occurredAt: "2026-06-15T10:00:00.000Z",
    idempotencyKey: `key-${id}`,
  };
}

describe("placement recommendation", () => {
  it("does not recommend n2 without stable grammar and reading evidence", () => {
    const result = recommendPlacement({
      skillLevels: {
        kana: "n1",
        vocabulary: "n2",
        kanji: "n2",
        grammar: "n3",
        reading: "n3",
      },
      answeredCount: 18,
      topicIdsByLevel: {
        n5: "topic-n5",
        n4: "topic-n4",
        n3: "topic-n3",
        n2: "topic-n2",
        n1: "topic-n1",
      },
    });

    expect(result.recommendedLevel).toBe("n3");
    expect(result.recommendedTopicId).toBe("topic-n3");
    expect(result.confidence).toBe("medium");
  });

  it("uses low confidence when fewer than 15 questions were answered", () => {
    expect(
      recommendPlacement({
        skillLevels: {
          kana: "n5",
          vocabulary: "n5",
          kanji: "n5",
          grammar: "n5",
          reading: "n5",
        },
        answeredCount: 10,
        topicIdsByLevel: {},
      }).confidence,
    ).toBe("low");
  });

  it("summarizes the highest correctly demonstrated level by skill", () => {
    const summaries = summarizePlacementSkills([
      answer("n5-g", "grammar", "n5", true),
      answer("n4-g", "grammar", "n4", true),
      answer("n3-g", "grammar", "n3", false),
    ]);

    expect(summaries.find((item) => item.skill === "grammar")).toMatchObject({
      highestStableLevel: "n4",
      answeredCount: 3,
      correctCount: 2,
    });
  });
});
