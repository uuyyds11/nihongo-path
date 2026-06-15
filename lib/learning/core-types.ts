export type KnowledgeKind =
  | "kana"
  | "vocabulary"
  | "kanji"
  | "grammar"
  | "listening"
  | "speaking";

export type SkillDimension =
  | "vocabulary"
  | "kanji"
  | "grammar"
  | "listening"
  | "speaking";

export type QuestionType =
  | "multiple_choice"
  | "typed_recall"
  | "kana_spelling"
  | "sentence_order"
  | "grammar_gap"
  | "kanji_reading"
  | "audio_choice"
  | "kana_pair"
  | "speaking_self_rating";

export type MasteryLevel =
  | "not_started"
  | "learning"
  | "familiar"
  | "proficient"
  | "mastered";

export type MemoryLearningState = "new" | "learning" | "review" | "relearning";

export type ReviewRating = "again" | "hard" | "good" | "easy";

export type EvaluationSource = "server" | "legacy_client";

export const masteryRank: Record<MasteryLevel, number> = {
  not_started: 0,
  learning: 1,
  familiar: 2,
  proficient: 3,
  mastered: 4,
};

export interface KnowledgeItemRecord {
  id: string;
  topicId: string;
  kind: KnowledgeKind;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  difficulty: number;
  primarySkill: SkillDimension;
  active: boolean;
}

export interface QuestionTemplateRecord {
  id: string;
  primaryKnowledgeItemId: string;
  questionType: QuestionType;
  prompt: Record<string, unknown>;
  answer: Record<string, unknown>;
  explanationId: string | null;
  difficulty: number;
  active: boolean;
}

export interface AnswerEvidence {
  isCorrect: boolean;
  evaluationSource: EvaluationSource;
  responseTimeMs: number;
  usedHint: boolean;
  uncertain: boolean;
  questionDifficulty: number;
  phase: "review" | "lesson" | "reinforcement" | "free_practice" | "migration";
}

export interface StoredMemoryState {
  userId: string;
  knowledgeItemId: string;
  dueAt: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  learningState: MemoryLearningState;
  lastReviewAt: string | null;
  lastRating: ReviewRating | null;
}

export interface MasteryEvidence {
  totalAttempts: number;
  correctAttempts: number;
  distinctQuestionTypes: number;
  delayedCorrectReviews: number;
  currentRetention: number;
  lastAttemptAt: string | null;
}

export interface MasteryStateRecord extends MasteryEvidence {
  userId: string;
  knowledgeItemId: string;
  level: MasteryLevel;
  score: number;
}

export type DailyGoalMinutes = 10 | 15 | 20;

export type StudySessionStatus = "active" | "completed" | "abandoned";

export type SessionTaskSegment =
  | "warmup"
  | "confirmation"
  | "lesson"
  | "reinforcement"
  | "retry"
  | "summary";

export type SessionTaskStatus = "pending" | "active" | "completed" | "skipped";

export interface DailyGoalRecord {
  userId: string;
  targetMinutes: DailyGoalMinutes;
  updatedAt: string;
}

export interface StudySessionRecord {
  id: string;
  userId: string;
  date: string;
  status: StudySessionStatus;
  targetMinutes: DailyGoalMinutes;
  startedAt: string;
  completedAt: string | null;
  summary: SessionSummaryRecord | null;
}

export interface SessionTaskRecord {
  id: string;
  sessionId: string;
  userId: string;
  orderIndex: number;
  segment: SessionTaskSegment;
  status: SessionTaskStatus;
  knowledgeItemId: string | null;
  questionTemplateId: string | null;
  questionType: QuestionType | null;
  prompt: Record<string, unknown> | null;
  answer: Record<string, unknown> | null;
  sourceTaskId: string | null;
  availableAtOrder: number | null;
  result: SessionTaskResult | null;
  completedAt: string | null;
}

export interface SessionTaskResult {
  idempotencyKey: string;
  isCorrect: boolean;
  feedback: AnswerFeedbackRecord;
}

export type AnswerFeedbackRecord =
  | { kind: "correct"; acceptedAnswer: unknown; message: string }
  | {
      kind: "incorrect";
      submittedAnswer: unknown;
      acceptedAnswer: unknown;
      message: string;
      willRetry: boolean;
    };

export interface SessionSummaryRecord {
  completedTaskCount: number;
  correctCount: number;
  incorrectCount: number;
  practicedItemIds: string[];
  weakItemIds: string[];
  retryTaskCount: number;
  nextAction: string;
}
