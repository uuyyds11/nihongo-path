import { describe, expect, it } from "vitest";
import { allCurriculum, n4Curriculum, n5Curriculum } from "@/lib/curriculum";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("n5 curriculum catalog", () => {
  it("exports all three topics in route order", () => {
    expect(n5Curriculum.map((definition) => definition.topic.code)).toEqual([
      "greetings-self-introduction",
      "numbers-time",
      "family-daily-life",
    ]);
  });

  it("has globally unique identifiers and no validation issues", () => {
    expect(validateCurriculum([...allCurriculum])).toEqual([]);
  });

  it("exports all three N4 topics in route order", () => {
    expect(n4Curriculum.map((definition) => definition.topic.code)).toEqual([
      "n4-verb-forms",
      "n4-experiences-plans",
      "n4-requests-rules",
    ]);
  });

  it("resolves every topic prerequisite", () => {
    const topicIds = new Set([
      "topic-kana-foundation",
      ...allCurriculum.map((definition) => definition.topic.id),
    ]);
    for (const definition of allCurriculum) {
      const prerequisite = definition.topic.prerequisiteTopicId;
      expect(prerequisite === null || topicIds.has(prerequisite)).toBe(true);
    }
  });
});
