import { describe, expect, it } from "vitest";
import { greetingsTopic } from "@/lib/curriculum/topics/greetings";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("greetings and self-introduction curriculum", () => {
  it("forms five ordered lessons after kana foundation", () => {
    expect(greetingsTopic.topic).toMatchObject({
      code: "greetings-self-introduction",
      orderIndex: 2,
      prerequisiteTopicId: "topic-kana-foundation",
    });
    expect(greetingsTopic.lessons.map((lesson) => lesson.orderIndex)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it("contains the required greeting, identity, and grammar content", () => {
    const searchable = greetingsTopic.knowledgeItems
      .map((item) => `${item.title} ${JSON.stringify(item.content)}`)
      .join("\n");

    for (const text of [
      "おはようございます",
      "こんにちは",
      "こんばんは",
      "わたし",
      "名前",
      "学生",
      "先生",
      "A は B です",
      "お名前は何ですか",
    ]) {
      expect(searchable).toContain(text);
    }
  });

  it("has explanations and at least two question types for every item", () => {
    expect(greetingsTopic.explanations).toHaveLength(
      greetingsTopic.knowledgeItems.length,
    );

    for (const item of greetingsTopic.knowledgeItems) {
      const types = new Set(
        greetingsTopic.questionTemplates
          .filter((template) => template.primaryKnowledgeItemId === item.id)
          .map((template) => template.questionType),
      );
      expect(types.size).toBeGreaterThanOrEqual(2);
    }
    expect(validateCurriculum([greetingsTopic])).toEqual([]);
  });
});
