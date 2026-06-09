import { describe, expect, it } from "vitest";
import { allKana } from "@/lib/content/kana";
import { kanaCoreSeed } from "@/lib/content/kana-learning-core";

const requiredTemplateTypes = ["typed_recall", "audio_choice", "kana_pair"] as const;

describe("kana learning-core seed", () => {
  it("defines the stable kana foundation topic", () => {
    expect(kanaCoreSeed.topic).toEqual({
      id: "topic-kana-foundation",
      courseId: "course-n5",
      code: "kana-foundation",
      title: "五十音基础",
      description: "平假名、片假名、读音与基础发音。",
      orderIndex: 1,
      prerequisiteTopicId: null,
      masteryWeights: {
        vocabulary: 0,
        kanji: 0,
        grammar: 0,
        listening: 0.5,
        speaking: 0.5,
      },
      active: true,
    });
  });

  it("creates one unique stable knowledge item per kana", () => {
    expect(kanaCoreSeed.knowledgeItems).toHaveLength(allKana.length);

    const knowledgeItemIds = kanaCoreSeed.knowledgeItems.map((item) => item.id);
    expect(new Set(knowledgeItemIds).size).toBe(allKana.length);

    for (const kana of allKana) {
      expect(kanaCoreSeed.knowledgeItems).toContainEqual({
        id: kana.id,
        topicId: kanaCoreSeed.topic.id,
        kind: "kana",
        slug: kana.id.replace(/^kana-/, ""),
        title: `${kana.hiragana} / ${kana.katakana}`,
        content: kana,
        difficulty: kana.soundType === "清音" ? 1 : 1.25,
        primarySkill: "listening",
        active: true,
      });
    }
  });

  it("creates exactly three unique required templates per kana", () => {
    expect(kanaCoreSeed.questionTemplates).toHaveLength(allKana.length * 3);

    const templateIds = kanaCoreSeed.questionTemplates.map((template) => template.id);
    expect(new Set(templateIds).size).toBe(templateIds.length);

    for (const kana of allKana) {
      const templates = kanaCoreSeed.questionTemplates.filter(
        (template) => template.primaryKnowledgeItemId === kana.id
      );

      expect(templates).toHaveLength(3);
      expect(templates.map((template) => template.questionType).sort()).toEqual(
        [...requiredTemplateTypes].sort()
      );
      expect(templates.map((template) => template.id).sort()).toEqual(
        requiredTemplateTypes.map((type) => `${kana.id}-${type.replace("_", "-")}`).sort()
      );
    }
  });

  it("builds the required prompt and accepted-answer payloads", () => {
    for (const kana of allKana) {
      expect(kanaCoreSeed.questionTemplates).toContainEqual({
        id: `${kana.id}-typed-recall`,
        primaryKnowledgeItemId: kana.id,
        questionType: "typed_recall",
        prompt: { hiragana: kana.hiragana, instruction: "输入罗马音" },
        answer: { accepted: [kana.romaji] },
        explanationId: null,
        difficulty: 1,
        active: true,
      });
      expect(kanaCoreSeed.questionTemplates).toContainEqual({
        id: `${kana.id}-audio-choice`,
        primaryKnowledgeItemId: kana.id,
        questionType: "audio_choice",
        prompt: { audioKey: kana.audioKey, instruction: "选择对应假名" },
        answer: { accepted: [kana.hiragana, kana.katakana] },
        explanationId: null,
        difficulty: 1.1,
        active: true,
      });
      expect(kanaCoreSeed.questionTemplates).toContainEqual({
        id: `${kana.id}-kana-pair`,
        primaryKnowledgeItemId: kana.id,
        questionType: "kana_pair",
        prompt: { hiragana: kana.hiragana, instruction: "选择对应片假名" },
        answer: { accepted: [kana.katakana] },
        explanationId: null,
        difficulty: 1.1,
        active: true,
      });
    }
  });

  it("keeps template references valid and accepted answers nonempty", () => {
    const knowledgeItemIds = new Set(kanaCoreSeed.knowledgeItems.map((item) => item.id));

    for (const template of kanaCoreSeed.questionTemplates) {
      expect(knowledgeItemIds.has(template.primaryKnowledgeItemId)).toBe(true);
      const accepted = template.answer.accepted;
      expect(Array.isArray(accepted)).toBe(true);
      expect(Array.isArray(accepted) ? accepted.length : 0).toBeGreaterThan(0);
    }
  });
});
