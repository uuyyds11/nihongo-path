import { curriculumItem, lesson } from "@/lib/curriculum/helpers";
import type {
  CurriculumCourseCode,
  CurriculumTopicDefinition,
} from "@/lib/curriculum/types";

interface BaseSeed {
  key: string;
  title: string;
  reading: string;
  meaning: string;
  example: string;
  exampleMeaning: string;
}

interface GrammarSeed extends BaseSeed {
  pattern: string;
  connection: string;
  commonMistake: string;
  discourseRole: string;
}

interface ReadingSeed extends BaseSeed {
  passage: string;
  summary: string;
  focus: string;
}

interface ListeningSeed extends BaseSeed {
  transcript: string;
  summary: string;
  focus: string;
}

export interface AdvancedTopicInput {
  courseCode: Exclude<CurriculumCourseCode, "n5" | "n4">;
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  prerequisiteTopicId: string;
  vocabulary: [BaseSeed, BaseSeed];
  grammar: [GrammarSeed, GrammarSeed, GrammarSeed];
  reading: ReadingSeed;
  listening: ListeningSeed;
  speaking: BaseSeed;
  confusion?: {
    sourceKey: string;
    targetKey: string;
    reason: string;
    contrast: string;
  };
}

export function createAdvancedTopic(
  input: AdvancedTopicInput,
): CurriculumTopicDefinition {
  const topicId = `topic-${input.code}`;
  const difficulty = Number(input.courseCode.slice(1));
  const levelDifficulty = 7 - difficulty;
  const vocabulary = input.vocabulary.map((seed) =>
    curriculumItem({
      ...seed,
      id: `word-${input.code}-${seed.key}`,
      topicId,
      kind: "vocabulary",
      primarySkill: "vocabulary",
      difficulty: levelDifficulty,
    }),
  );
  const grammar = input.grammar.map((seed) =>
    curriculumItem({
      ...seed,
      id: `grammar-${input.code}-${seed.key}`,
      topicId,
      kind: "grammar",
      primarySkill: "grammar",
      difficulty: levelDifficulty,
      content: {
        pattern: seed.pattern,
        connection: seed.connection,
        commonMistake: seed.commonMistake,
        discourseRole: seed.discourseRole,
      },
    }),
  );
  const reading = curriculumItem({
    ...input.reading,
    id: `word-${input.code}-reading`,
    topicId,
    kind: "vocabulary",
    primarySkill: "vocabulary",
    difficulty: levelDifficulty,
    content: {
      contentType: "reading",
      passage: input.reading.passage,
      summary: input.reading.summary,
      focus: input.reading.focus,
    },
  });
  const listening = curriculumItem({
    ...input.listening,
    id: `listening-${input.code}`,
    topicId,
    kind: "listening",
    primarySkill: "listening",
    difficulty: levelDifficulty,
    content: {
      transcript: input.listening.transcript,
      summary: input.listening.summary,
      focus: input.listening.focus,
    },
  });
  const speaking = curriculumItem({
    ...input.speaking,
    id: `speaking-${input.code}`,
    topicId,
    kind: "speaking",
    primarySkill: "speaking",
    difficulty: levelDifficulty,
  });
  const bundles = [...vocabulary, ...grammar, reading, listening, speaking];
  const ids = bundles.map((bundle) => bundle.item.id);

  return {
    topic: {
      id: topicId,
      courseId: `course-${input.courseCode}`,
      code: input.code,
      title: input.title,
      description: input.description,
      orderIndex: input.orderIndex,
      prerequisiteTopicId: input.prerequisiteTopicId,
      masteryWeights: {
        vocabulary: 0.2,
        kanji: 0,
        grammar: 0.35,
        listening: 0.25,
        speaking: 0.2,
      },
      active: true,
    },
    lessons: [
      lesson(topicId, "language", "核心表达", "掌握主题词汇与第一组结构。", 1, [
        ids[0],
        ids[1],
        ids[2],
      ]),
      lesson(topicId, "reading", "结构阅读", "识别语法作用并梳理文章结构。", 2, [
        ids[3],
        ids[4],
        ids[5],
      ]),
      lesson(topicId, "output", "听说整合", "从自然听力输入过渡到完整表达。", 3, [
        ids[6],
        ids[7],
      ]),
    ],
    knowledgeItems: bundles.map((bundle) => bundle.item),
    questionTemplates: bundles.flatMap((bundle) => bundle.templates),
    explanations: bundles.map((bundle) => bundle.explanation),
    confusionLinks: input.confusion
      ? [
          {
            id: `confusion-${input.code}`,
            sourceKnowledgeItemId: `grammar-${input.code}-${input.confusion.sourceKey}`,
            targetKnowledgeItemId: `grammar-${input.code}-${input.confusion.targetKey}`,
            reason: input.confusion.reason,
            contrast: input.confusion.contrast,
          },
        ]
      : [],
  };
}
