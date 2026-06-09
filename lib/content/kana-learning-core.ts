import { allKana } from "@/lib/content/kana";
import type { KnowledgeItemRecord, QuestionTemplateRecord } from "@/lib/learning/core-types";

const topic = {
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
} as const;

const knowledgeItems: KnowledgeItemRecord[] = allKana.map((kana) => ({
  id: kana.id,
  topicId: topic.id,
  kind: "kana",
  slug: kana.id.replace(/^kana-/, ""),
  title: `${kana.hiragana} / ${kana.katakana}`,
  content: { ...kana },
  difficulty: kana.soundType === "清音" ? 1 : 1.25,
  primarySkill: "listening",
  active: true,
}));

const questionTemplates: QuestionTemplateRecord[] = allKana.flatMap(
  (kana): QuestionTemplateRecord[] => [
    {
      id: `${kana.id}-typed-recall`,
      primaryKnowledgeItemId: kana.id,
      questionType: "typed_recall",
      prompt: { hiragana: kana.hiragana, instruction: "输入罗马音" },
      answer: { accepted: [kana.romaji] },
      explanationId: null,
      difficulty: 1,
      active: true,
    },
    {
      id: `${kana.id}-audio-choice`,
      primaryKnowledgeItemId: kana.id,
      questionType: "audio_choice",
      prompt: { audioKey: kana.audioKey, instruction: "选择对应假名" },
      answer: { accepted: [kana.hiragana, kana.katakana] },
      explanationId: null,
      difficulty: 1.1,
      active: true,
    },
    {
      id: `${kana.id}-kana-pair`,
      primaryKnowledgeItemId: kana.id,
      questionType: "kana_pair",
      prompt: { hiragana: kana.hiragana, instruction: "选择对应片假名" },
      answer: { accepted: [kana.katakana] },
      explanationId: null,
      difficulty: 1.1,
      active: true,
    },
  ]
);

export const kanaCoreSeed = { topic, knowledgeItems, questionTemplates };
