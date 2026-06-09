export type StageCode = "kana" | "n5" | "n4" | "n3" | "n2" | "n1";
export type TaskType = "review" | "learn" | "practice" | "quiz";
export type ProgressStatus = "new" | "learning" | "familiar" | "mastered";
export type KanaSoundType = "清音" | "浊音" | "半浊音";
export type PronunciationStatus = "steady" | "needs_practice";
export type KanaTrainingMode = "recognition" | "listening" | "kana_pair" | "pronunciation";
export type KanaPracticeMode = Exclude<KanaTrainingMode, "pronunciation">;
export type KanaPracticeDirection =
  | "hiragana_to_romaji"
  | "katakana_to_romaji"
  | "audio_to_hiragana"
  | "audio_to_katakana"
  | "hiragana_to_katakana"
  | "katakana_to_hiragana";
export type KanaPhaseCode = "basic" | "voiced";
export type DailyTaskStatus = "pending" | "completed" | "skipped";

export interface KanaItem {
  id: string;
  row: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  hint: string;
  pronunciationHint: string;
  mouthShape: string;
  commonMistake: string;
  soundType: KanaSoundType;
  audioKey: string;
}

export interface VocabularyItem {
  id: string;
  kana: string;
  kanji?: string;
  romaji: string;
  meaning: string;
  example: string;
}

export interface GrammarPoint {
  id: string;
  title: string;
  pattern: string;
  meaning: string;
  explanation: string;
  example: string;
}

export interface LearningStage {
  code: StageCode;
  title: string;
  description: string;
  orderIndex: number;
}

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  taskType: TaskType;
  estimatedMinutes: number;
  href: string;
}

export interface ProgressRecord {
  userId: string;
  itemType: "kana" | "word" | "grammar_point" | "question";
  itemId: string;
  status: ProgressStatus;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
}

export interface PronunciationProgressRecord {
  id: string;
  userId: string;
  itemId: string;
  status: PronunciationStatus;
  practiceCount: number;
  lastPracticedAt: string;
  lastSelfRating: PronunciationStatus;
}

export interface KanaModeProgressRecord {
  id: string;
  userId: string;
  itemId: string;
  mode: KanaPracticeMode;
  status: ProgressStatus | "steady";
  srsLevel: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  lastPracticedAt: string | null;
  nextReviewAt: string | null;
}

export interface MistakeRecord {
  id: string;
  userId: string;
  itemId: string;
  mode: KanaTrainingMode;
  direction: KanaPracticeDirection | "pronunciation_self_rating";
  wrongCount: number;
  lastWrongAt: string | null;
  lastCorrectAt: string | null;
  active: number;
}

export interface DailyTaskRecord {
  id: string;
  userId: string;
  date: string;
  taskId: string;
  taskType: TaskType;
  mode: KanaTrainingMode | "summary";
  status: DailyTaskStatus;
  targetItemIdsJson: string;
  completedAt: string | null;
}

export interface KanaDailyTask extends DailyTask {
  mode: KanaTrainingMode | "summary";
  status: DailyTaskStatus;
  targetItemIds: string[];
}
