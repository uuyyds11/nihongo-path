import type {
  CurriculumExplanationDefinition,
  CurriculumLessonDefinition,
} from "@/lib/curriculum/types";
import type {
  KnowledgeItemRecord,
  QuestionTemplateRecord,
} from "@/lib/learning/core-types";

interface ContentInput {
  id: string;
  topicId: string;
  kind: KnowledgeItemRecord["kind"];
  title: string;
  reading: string;
  meaning: string;
  example: string;
  exampleMeaning: string;
  primarySkill: KnowledgeItemRecord["primarySkill"];
  difficulty?: number;
  content?: Record<string, unknown>;
  choices?: string[];
}

export interface CurriculumItemBundle {
  item: KnowledgeItemRecord;
  templates: QuestionTemplateRecord[];
  explanation: CurriculumExplanationDefinition;
}

export function curriculumItem(input: ContentInput): CurriculumItemBundle {
  const explanationId = `explanation-${input.id}`;
  const choices = [...new Set([input.meaning, ...(input.choices ?? ["其他表达", "不确定"])])];
  const item: KnowledgeItemRecord = {
    id: input.id,
    topicId: input.topicId,
    kind: input.kind,
    slug: input.id.replace(/^(word|kanji|grammar|listening|speaking)-/, ""),
    title: input.title,
    content: {
      reading: input.reading,
      meaning: input.meaning,
      example: input.example,
      exampleMeaning: input.exampleMeaning,
      ...input.content,
    },
    difficulty: input.difficulty ?? 1,
    primarySkill: input.primarySkill,
    active: true,
  };
  const templates = templatesFor(input, explanationId, choices);
  const explanation: CurriculumExplanationDefinition = {
    id: explanationId,
    knowledgeItemId: input.id,
    title: input.title,
    summary: `${input.title}：${input.meaning}`,
    detail: `读作 ${input.reading}。${input.meaning}`,
    examples: [
      {
        japanese: input.example,
        meaning: input.exampleMeaning,
      },
    ],
  };

  return { item, templates, explanation };
}

export function lesson(
  topicId: string,
  code: string,
  title: string,
  description: string,
  orderIndex: number,
  knowledgeItemIds: string[],
): CurriculumLessonDefinition {
  return {
    id: `lesson-${topicId.replace(/^topic-/, "")}-${code}`,
    topicId,
    code,
    title,
    description,
    orderIndex,
    estimatedMinutes: 5,
    active: true,
    items: knowledgeItemIds.map((knowledgeItemId, index) => ({
      knowledgeItemId,
      orderIndex: index + 1,
      role: index === knowledgeItemIds.length - 1 ? "practice" : "teach",
    })),
  };
}

function templatesFor(
  input: ContentInput,
  explanationId: string,
  choices: string[],
): QuestionTemplateRecord[] {
  if (input.kind === "listening") {
    return [
      template(input, explanationId, "audio_choice", {
        audioKey: input.id,
        instruction: "听表达并输入中文意思",
        choices,
      }, [input.meaning]),
      template(input, explanationId, "typed_recall", {
        text: input.reading,
        instruction: "输入听到的日语表达",
      }, [input.title, input.reading]),
    ];
  }

  if (input.kind === "speaking") {
    return [
      template(input, explanationId, "speaking_self_rating", {
        text: input.example,
        instruction: "先听示范、逐段跟读，再完成口语自评",
        coachKnowledgeItemId: input.id,
      }, ["steady"]),
      template(input, explanationId, "sentence_order", {
        text: input.example,
        instruction: "输入完整句子",
      }, [input.example]),
    ];
  }

  const recallType =
    input.kind === "kanji"
      ? "kanji_reading"
      : input.kind === "grammar"
        ? "grammar_gap"
        : "typed_recall";

  return [
    template(input, explanationId, recallType, {
      text: input.title,
      instruction: input.kind === "kanji" ? "输入读音" : "输入中文意思",
    }, input.kind === "kanji" ? [input.reading] : [input.meaning]),
    template(input, explanationId, "multiple_choice", {
      text: input.title,
      instruction: "选择或输入正确含义",
      choices,
    }, [input.meaning]),
  ];
}

function template(
  input: ContentInput,
  explanationId: string,
  questionType: QuestionTemplateRecord["questionType"],
  prompt: Record<string, unknown>,
  accepted: unknown[],
): QuestionTemplateRecord {
  return {
    id: `question-${input.id}-${questionType}`,
    primaryKnowledgeItemId: input.id,
    questionType,
    prompt,
    answer: { accepted },
    explanationId,
    difficulty: (input.difficulty ?? 1) + (questionType === "multiple_choice" ? 0 : 0.1),
    active: true,
  };
}
