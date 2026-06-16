import type { CurriculumCourseCode } from "@/lib/curriculum/types";

export type OutputLevel = CurriculumCourseCode;
export type OutputTaskType = "retell" | "sentence_build" | "micro_writing";
export type OutputSourceType =
  | "curriculum_speaking"
  | "curriculum_listening"
  | "curriculum_reading";
export type OutputTaskStatus = "new" | "learning" | "steady" | "needs_practice";
export type OutputEvaluationRating = "pass" | "almost" | "retry";
export type OutputEventType = "reveal_hint" | "reveal_sample" | "complete_session";
export type OutputSelfRating = "steady" | "almost" | "needs_practice";

export interface OutputTask {
  id: string;
  level: OutputLevel;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  title: string;
  scenario: string;
  sourceType: OutputSourceType;
  sourceId: string;
  taskType: OutputTaskType;
  prompt: string;
  keywords: string[];
  targetPatterns: string[];
  sampleAnswer: string;
  coachingNotes: string[];
  relatedKnowledgeItemIds: string[];
  difficulty: number;
}

export interface OutputProgressRecord {
  userId: string;
  taskId: string;
  level: OutputLevel;
  taskType: OutputTaskType;
  sourceType: OutputSourceType;
  sourceId: string;
  practiceCount: number;
  completionCount: number;
  hintRevealCount: number;
  sampleRevealCount: number;
  lastSubmission: string | null;
  lastSelfRating: "steady" | "almost" | "needs_practice" | null;
  status: OutputTaskStatus;
  lastPracticedAt: string | null;
  updatedAt: string;
}

export interface OutputTaskSummary extends OutputTask {
  progress: OutputProgressRecord;
}

export interface OutputWorkspaceData extends OutputTaskSummary {
  nextTaskId: string | null;
}

export interface OutputEvaluationResult {
  normalizedSubmitted: string;
  charCount: number;
  minLength: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  rating: OutputEvaluationRating;
  accepted: boolean;
  message: string;
}
