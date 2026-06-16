export type GrowthSkill =
  | "review"
  | "reading"
  | "listening"
  | "output"
  | "pronunciation";

export type GrowthStatus = "strong" | "steady" | "attention" | "empty";

export interface GrowthAnswerEventEvidence {
  occurredAt: string;
  isCorrect: boolean;
}

export interface GrowthListeningEvidence {
  knowledgeItemId: string;
  playCount: number;
  slowPlayCount: number;
  dictationAttemptCount: number;
  dictationBestScore: number;
  shadowingAttemptCount: number;
  shadowingStatus: string;
  lastPracticedAt: string | null;
}

export interface GrowthOutputEvidence {
  taskId: string;
  level: string;
  taskType: string;
  practiceCount: number;
  completionCount: number;
  lastSelfRating: string | null;
  status: string;
  lastPracticedAt: string | null;
}

export interface GrowthReadingEvidence {
  documentCount: number;
  savedItemCount: number;
  recentSavedItemCount: number;
  lastReadAt: string | null;
}

export interface GrowthPronunciationEvidence {
  practicedCount: number;
  needsPracticeCount: number;
  lastPracticedAt: string | null;
}

export interface GrowthReportInput {
  completedStudyDates: string[];
  dueReviewCount: number;
  answerEvents: GrowthAnswerEventEvidence[];
  listeningProgress: GrowthListeningEvidence[];
  outputProgress: GrowthOutputEvidence[];
  reading: GrowthReadingEvidence;
  pronunciation: GrowthPronunciationEvidence;
}

export interface GrowthOverview {
  completedDays: number;
  studyStreak: number;
  dueReviewCount: number;
  touchedSkillCount: number;
  totalPracticeEvidence: number;
}

export interface GrowthAction {
  id: string;
  label: string;
  description: string;
  href: string;
  priority: "high" | "medium" | "low";
}

export interface GrowthSkillSummary {
  skill: GrowthSkill;
  label: string;
  status: GrowthStatus;
  evidenceCount: number;
  detail: string;
  suggestion: string;
  href: string;
}

export interface GrowthDayActivity {
  date: string;
  label: string;
  completed: boolean;
  skills: GrowthSkill[];
  evidenceCount: number;
}

export interface GrowthWeakPoint {
  id: string;
  skill: GrowthSkill;
  label: string;
  reason: string;
  href: string;
  severity: "high" | "medium" | "low";
  score: number;
}

export interface GrowthReport {
  generatedAt: string;
  weekStart: string;
  weekEnd: string;
  overview: GrowthOverview;
  nextActions: GrowthAction[];
  skillBalance: GrowthSkillSummary[];
  activity: GrowthDayActivity[];
  weakPoints: GrowthWeakPoint[];
  statusDraft: string;
}
