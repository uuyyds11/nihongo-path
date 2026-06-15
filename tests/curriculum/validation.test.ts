import { describe, expect, it } from "vitest";
import type { CurriculumTopicDefinition } from "@/lib/curriculum/types";
import { validateCurriculum } from "@/lib/curriculum/validate";

function validTopic(): CurriculumTopicDefinition {
  return {
    topic: {
      id: "topic-test",
      courseId: "course-n5",
      code: "test",
      title: "测试主题",
      description: "用于课程校验测试。",
      orderIndex: 2,
      prerequisiteTopicId: "topic-kana-foundation",
      masteryWeights: {
        vocabulary: 0.4,
        kanji: 0.1,
        grammar: 0.2,
        listening: 0.2,
        speaking: 0.1,
      },
      active: true,
    },
    lessons: [
      {
        id: "lesson-test-1",
        topicId: "topic-test",
        code: "lesson-1",
        title: "第一课",
        description: "测试课程。",
        orderIndex: 1,
        estimatedMinutes: 5,
        active: true,
        items: [{ knowledgeItemId: "word-test", orderIndex: 1, role: "teach" }],
      },
    ],
    knowledgeItems: [
      {
        id: "word-test",
        topicId: "topic-test",
        kind: "vocabulary",
        slug: "test",
        title: "テスト",
        content: { meaning: "测试" },
        difficulty: 1,
        primarySkill: "vocabulary",
        active: true,
      },
    ],
    questionTemplates: [
      {
        id: "question-test-recall",
        primaryKnowledgeItemId: "word-test",
        questionType: "typed_recall",
        prompt: { text: "テスト", instruction: "输入中文意思" },
        answer: { accepted: ["测试"] },
        explanationId: "explanation-test",
        difficulty: 1,
        active: true,
      },
      {
        id: "question-test-choice",
        primaryKnowledgeItemId: "word-test",
        questionType: "multiple_choice",
        prompt: { text: "テスト", choices: ["测试", "学习"] },
        answer: { accepted: ["测试"] },
        explanationId: "explanation-test",
        difficulty: 1.1,
        active: true,
      },
    ],
    explanations: [
      {
        id: "explanation-test",
        knowledgeItemId: "word-test",
        title: "テスト",
        summary: "表示测试。",
        detail: "外来语 test 的片假名写法。",
        examples: [{ japanese: "テストです。", meaning: "是测试。" }],
      },
    ],
    confusionLinks: [],
  };
}

describe("curriculum validation", () => {
  it("accepts a complete topic", () => {
    expect(validateCurriculum([validTopic()])).toEqual([]);
  });

  it("accepts an N4 topic course identifier", () => {
    const topic = validTopic();
    topic.topic.courseId = "course-n4";
    expect(validateCurriculum([topic])).toEqual([]);
  });

  it("requires N4 grammar metadata", () => {
    const topic = validTopic();
    topic.topic.courseId = "course-n4";
    topic.knowledgeItems[0] = {
      ...topic.knowledgeItems[0],
      kind: "grammar",
      primarySkill: "grammar",
      content: { meaning: "测试语法" },
    };
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "missing_grammar_metadata",
        id: "word-test",
      }),
    );
  });

  it("requires N4 listening and speaking text metadata", () => {
    const topic = validTopic();
    topic.topic.courseId = "course-n4";
    topic.knowledgeItems[0] = {
      ...topic.knowledgeItems[0],
      kind: "listening",
      primarySkill: "listening",
      content: { meaning: "测试听力" },
    };
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "missing_audio_metadata",
        id: "word-test",
      }),
    );
  });

  it("requires advanced grammar discourse metadata", () => {
    const topic = validTopic();
    topic.topic.courseId = "course-n3";
    topic.knowledgeItems[0] = {
      ...topic.knowledgeItems[0],
      kind: "grammar",
      primarySkill: "grammar",
      content: {
        pattern: "普通形＋わけだ",
        connection: "普通形后接",
        commonMistake: "不要和理由说明混淆",
      },
    };
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "missing_grammar_metadata",
        id: "word-test",
      }),
    );
  });

  it("requires advanced reading and listening metadata", () => {
    const topic = validTopic();
    topic.topic.courseId = "course-n2";
    topic.knowledgeItems[0] = {
      ...topic.knowledgeItems[0],
      content: { contentType: "reading", passage: "本文" },
    };
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "missing_reading_metadata",
        id: "word-test",
      }),
    );
  });

  it("rejects duplicate identifiers", () => {
    const topic = validTopic();
    expect(validateCurriculum([topic, topic])).toContainEqual(
      expect.objectContaining({ code: "duplicate_id", id: "topic-test" }),
    );
  });

  it("requires two distinct active question types per item", () => {
    const topic = validTopic();
    topic.questionTemplates = topic.questionTemplates.slice(0, 1);
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "insufficient_question_types",
        id: "word-test",
      }),
    );
  });

  it("rejects broken lesson item references", () => {
    const topic = validTopic();
    topic.lessons[0].items[0].knowledgeItemId = "word-missing";
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({ code: "broken_reference", id: "word-missing" }),
    );
  });

  it("rejects templates without accepted answers", () => {
    const topic = validTopic();
    topic.questionTemplates[0].answer = { accepted: [] };
    expect(validateCurriculum([topic])).toContainEqual(
      expect.objectContaining({
        code: "missing_answer",
        id: "question-test-recall",
      }),
    );
  });
});
