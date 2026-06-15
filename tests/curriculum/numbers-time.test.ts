import { describe, expect, it } from "vitest";
import { numbersTimeTopic } from "@/lib/curriculum/topics/numbers-time";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("numbers and time curriculum", () => {
  it("contains five ordered lessons", () => {
    expect(numbersTimeTopic.topic).toMatchObject({
      code: "numbers-time",
      orderIndex: 3,
    });
    expect(numbersTimeTopic.lessons.map((lesson) => lesson.orderIndex)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it("covers numbers, basic kanji, and asking the time", () => {
    const searchable = numbersTimeTopic.knowledgeItems
      .map((item) => `${item.title} ${JSON.stringify(item.content)}`)
      .join("\n");

    for (const text of [
      "いち",
      "じゅう",
      "一",
      "二",
      "三",
      "時",
      "今何時ですか",
      "三時",
    ]) {
      expect(searchable).toContain(text);
    }
  });

  it("uses two question types per item and passes validation", () => {
    for (const item of numbersTimeTopic.knowledgeItems) {
      const types = new Set(
        numbersTimeTopic.questionTemplates
          .filter((template) => template.primaryKnowledgeItemId === item.id)
          .map((template) => template.questionType),
      );
      expect(types.size).toBeGreaterThanOrEqual(2);
    }
    expect(validateCurriculum([numbersTimeTopic])).toEqual([]);
  });
});
