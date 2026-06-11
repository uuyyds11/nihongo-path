import type {
  KnowledgeItemRecord,
  QuestionTemplateRecord,
  SkillDimension,
} from "@/lib/learning/core-types";

export type LessonItemRole = "teach" | "example" | "practice";

export interface CurriculumLessonDefinition {
  id: string;
  topicId: string;
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  estimatedMinutes: number;
  active: boolean;
  items: Array<{
    knowledgeItemId: string;
    orderIndex: number;
    role: LessonItemRole;
  }>;
}

export interface CurriculumExplanationExample {
  japanese: string;
  reading?: string;
  meaning: string;
}

export interface CurriculumExplanationDefinition {
  id: string;
  knowledgeItemId: string;
  title: string;
  summary: string;
  detail: string;
  examples: CurriculumExplanationExample[];
}

export interface CurriculumConfusionDefinition {
  id: string;
  sourceKnowledgeItemId: string;
  targetKnowledgeItemId: string;
  reason: string;
  contrast: string;
}

export interface CurriculumTopicDefinition {
  topic: {
    id: string;
    courseId: "course-n5";
    code: string;
    title: string;
    description: string;
    orderIndex: number;
    prerequisiteTopicId: string | null;
    masteryWeights: Record<SkillDimension, number>;
    active: boolean;
  };
  lessons: CurriculumLessonDefinition[];
  knowledgeItems: KnowledgeItemRecord[];
  questionTemplates: QuestionTemplateRecord[];
  explanations: CurriculumExplanationDefinition[];
  confusionLinks: CurriculumConfusionDefinition[];
}
