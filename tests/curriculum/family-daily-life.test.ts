import { describe, expect, it } from "vitest";
import { familyDailyLifeTopic } from "@/lib/curriculum/topics/family-daily-life";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("family and daily life curriculum", () => {
  it("contains five ordered lessons", () => {
    expect(familyDailyLifeTopic.topic).toMatchObject({
      code: "family-daily-life",
      orderIndex: 4,
    });
    expect(familyDailyLifeTopic.lessons.map((lesson) => lesson.orderIndex)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it("covers family, daily verbs, and particles", () => {
    const searchable = familyDailyLifeTopic.knowledgeItems
      .map((item) => `${item.title} ${JSON.stringify(item.content)}`)
      .join("\n");

    for (const text of [
      "家族",
      "父",
      "母",
      "兄",
      "姉",
      "起きます",
      "食べます",
      "行きます",
      "帰ります",
      "を",
      "に",
    ]) {
      expect(searchable).toContain(text);
    }
  });

  it("passes curriculum validation", () => {
    expect(validateCurriculum([familyDailyLifeTopic])).toEqual([]);
  });
});
