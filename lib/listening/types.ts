import type { CurriculumCourseCode } from "@/lib/curriculum/types";
import type { OutputWorkspaceData } from "@/lib/output/types";

export type ListeningLevel = CurriculumCourseCode;
export type ListeningEventType =
  | "play"
  | "slow_play"
  | "reveal_transcript"
  | "complete_session";
export type ShadowingStatus = "unseen" | "steady" | "needs_practice";
export type DictationRating = "steady" | "partial" | "retry";
export type ListeningLoopStage =
  | "initial"
  | "same_day"
  | "day_1"
  | "day_2"
  | "day_4"
  | "day_7"
  | "day_14"
  | "day_28";
export type ListeningLoopPhase =
  | "blind_listening"
  | "intensive_listening"
  | "shadowing"
  | "retelling";
export type ListeningLoopStatus =
  | "not_started"
  | "in_progress"
  | "scheduled"
  | "passed";
export type ListeningDifficultyRating = "easy" | "suitable" | "hard";
export type ListeningLoopAction =
  | "start_stage"
  | "set_difficulty"
  | "set_sentence"
  | "advance_phase";

export interface ListeningProgressRecord {
  userId: string;
  knowledgeItemId: string;
  playCount: number;
  slowPlayCount: number;
  transcriptRevealCount: number;
  dictationAttemptCount: number;
  dictationBestScore: number;
  shadowingAttemptCount: number;
  shadowingStatus: ShadowingStatus;
  completedSessionCount: number;
  loopStatus: ListeningLoopStatus;
  loopStage: ListeningLoopStage;
  loopPhase: ListeningLoopPhase;
  currentSentenceIndex: number;
  difficultyRating: ListeningDifficultyRating | null;
  loopCycle: number;
  loopStageStartedAt: string | null;
  nextLoopReviewAt: string | null;
  loopCompletedAt: string | null;
  lastPracticedAt: string | null;
  updatedAt: string;
}

export interface ListeningTrack {
  knowledgeItemId: string;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  level: ListeningLevel;
  title: string;
  transcript: string;
  summary: string;
  focus: string;
  sentences: string[];
  difficulty: number;
  audioPath: string;
}

export interface ListeningTrackSummary extends ListeningTrack {
  progress: ListeningProgressRecord;
}

export interface ListeningLoopView {
  status: ListeningLoopStatus;
  stage: ListeningLoopStage;
  phase: ListeningLoopPhase;
  stageNumber: number;
  stageCount: 8;
  isDue: boolean;
  dueAt: string | null;
}

export interface ListeningPriorityData {
  track: ListeningTrack;
  progress: ListeningProgressRecord;
  loop: ListeningLoopView;
}

export interface DictationResult {
  expected: string;
  submitted: string;
  normalizedExpected: string;
  normalizedSubmitted: string;
  distance: number;
  score: number;
  rating: DictationRating;
  message: string;
}

export interface ListeningWorkspaceData extends ListeningTrackSummary {
  loop: ListeningLoopView;
  retellingTask: OutputWorkspaceData;
  nextTrackId: string | null;
}
