import { describe, expect, it } from "vitest";
import { verbFormsTopic } from "@/lib/curriculum/topics/n4/verb-forms";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("N4 verb forms topic", () => {
  it("contains three ordered lessons and passes validation", () => {
    expect(verbFormsTopic.topic).toMatchObject({
      id: "topic-n4-verb-forms",
      courseId: "course-n4",
      orderIndex: 1,
      prerequisiteTopicId: "topic-family-daily-life",
    });
    expect(verbFormsTopic.lessons.map((lesson) => lesson.code)).toEqual([
      "verb-groups",
      "te-form",
      "past-negative",
    ]);
    expect(validateCurriculum([verbFormsTopic])).toEqual([]);
  });

  it("covers vocabulary, grammar, listening, and speaking", () => {
    expect(new Set(verbFormsTopic.knowledgeItems.map((item) => item.kind))).toEqual(
      new Set(["vocabulary", "grammar", "listening", "speaking"]),
    );
  });
});
