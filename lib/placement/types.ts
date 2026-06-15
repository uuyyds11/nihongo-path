import type { CurriculumCourseCode } from "@/lib/curriculum/types";

export type LearningLevel = "kana" | CurriculumCourseCode;
export type PlacementSkill =
  | "kana"
  | "vocabulary"
  | "kanji"
  | "grammar"
  | "reading";
export type PlacementAttemptStatus = "active" | "completed" | "abandoned";
export type LearningStartMode = "placement" | "zero" | "manual";
export type RouteConfirmationStatus = "pending_confirmation" | "confirmed";
export type RouteConfirmationSource = "placement" | "manual_skip" | "practice";

export interface PlacementAttemptRecord {
  id: string;
  userId: string;
  status: PlacementAttemptStatus;
  recommendedLevel: LearningLevel | null;
  recommendedTopicId: string | null;
  result: PlacementResult | null;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
}

export interface PlacementAnswerRecord {
  id: string;
  attemptId: string;
  userId: string;
  questionTemplateId: string;
  knowledgeItemId: string;
  level: LearningLevel;
  skill: PlacementSkill;
  difficulty: number;
  isCorrect: boolean;
  uncertain: boolean;
  responseTimeMs: number;
  answer: Record<string, unknown>;
  occurredAt: string;
  idempotencyKey: string;
}

export interface PlacementQuestion {
  questionTemplateId: string;
  knowledgeItemId: string;
  level: LearningLevel;
  skill: PlacementSkill;
  difficulty: number;
  prompt: Record<string, unknown>;
  answer: Record<string, unknown>;
}

export interface PlacementSkillResult {
  skill: PlacementSkill;
  highestStableLevel: LearningLevel;
  answeredCount: number;
  correctCount: number;
  stoppedAfterFailures: boolean;
}

export interface PlacementResult {
  recommendedLevel: LearningLevel;
  recommendedTopicId: string | null;
  confidence: "low" | "medium" | "high";
  skills: PlacementSkillResult[];
  pendingCourseCodes: CurriculumCourseCode[];
}

export interface UserLearningPreference {
  userId: string;
  startMode: LearningStartMode;
  currentLevel: LearningLevel;
  currentTopicId: string | null;
  placementAttemptId: string | null;
  updatedAt: string;
}

export interface RouteConfirmationRecord {
  userId: string;
  scopeType: "topic";
  scopeId: string;
  status: RouteConfirmationStatus;
  source: RouteConfirmationSource;
  sampledItemCount: number;
  failedItemCount: number;
  updatedAt: string;
}

const learningLevels = new Set<LearningLevel>([
  "kana",
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
]);
const placementSkills = new Set<PlacementSkill>([
  "kana",
  "vocabulary",
  "kanji",
  "grammar",
  "reading",
]);

export function isLearningLevel(value: unknown): value is LearningLevel {
  return (
    typeof value === "string" && learningLevels.has(value as LearningLevel)
  );
}

export function isPlacementSkill(value: unknown): value is PlacementSkill {
  return (
    typeof value === "string" &&
    placementSkills.has(value as PlacementSkill)
  );
}
