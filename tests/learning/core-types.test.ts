import { describe, expect, it } from "vitest";
import { masteryRank } from "@/lib/learning/core-types";
import type {
  AnswerEvidence,
  KnowledgeItemRecord,
  MasteryEvidence,
  MasteryLevel,
  MasteryStateRecord,
  QuestionTemplateRecord,
  QuestionType,
  SessionSummaryRecord,
  SessionTaskRecord,
  SessionTaskResult,
  StudySessionRecord,
  StoredMemoryState,
} from "@/lib/learning/core-types";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Shape<Value> = { [Key in keyof Value]: Value[Key] };

type ExpectedQuestionType =
  | "multiple_choice"
  | "typed_recall"
  | "kana_spelling"
  | "sentence_order"
  | "grammar_gap"
  | "kanji_reading"
  | "audio_choice"
  | "kana_pair"
  | "speaking_self_rating";

type _CoreTypeContractAssertions = [
  Expect<Equal<QuestionType, ExpectedQuestionType>>,
  Expect<
    Equal<
      Shape<KnowledgeItemRecord>,
      {
        id: string;
        topicId: string;
        kind: "kana" | "vocabulary" | "kanji" | "grammar" | "listening" | "speaking";
        slug: string;
        title: string;
        content: Record<string, unknown>;
        difficulty: number;
        primarySkill: "vocabulary" | "kanji" | "grammar" | "listening" | "speaking";
        active: boolean;
      }
    >
  >,
  Expect<
    Equal<
      Shape<QuestionTemplateRecord>,
      {
        id: string;
        primaryKnowledgeItemId: string;
        questionType: ExpectedQuestionType;
        prompt: Record<string, unknown>;
        answer: Record<string, unknown>;
        explanationId: string | null;
        difficulty: number;
        active: boolean;
      }
    >
  >,
  Expect<
    Equal<
      Shape<AnswerEvidence>,
      {
        isCorrect: boolean;
        evaluationSource: "server" | "legacy_client";
        responseTimeMs: number;
        usedHint: boolean;
        uncertain: boolean;
        questionDifficulty: number;
        phase: "review" | "lesson" | "reinforcement" | "free_practice" | "migration";
      }
    >
  >,
  Expect<
    Equal<
      Shape<StoredMemoryState>,
      {
        userId: string;
        knowledgeItemId: string;
        dueAt: string;
        stability: number;
        difficulty: number;
        elapsedDays: number;
        scheduledDays: number;
        reps: number;
        lapses: number;
        learningState: "new" | "learning" | "review" | "relearning";
        lastReviewAt: string | null;
        lastRating: "again" | "hard" | "good" | "easy" | null;
      }
    >
  >,
  Expect<
    Equal<
      Shape<MasteryEvidence>,
      {
        totalAttempts: number;
        correctAttempts: number;
        distinctQuestionTypes: number;
        delayedCorrectReviews: number;
        currentRetention: number;
        lastAttemptAt: string | null;
      }
    >
  >,
  Expect<
    Equal<
      Shape<MasteryStateRecord>,
      {
        userId: string;
        knowledgeItemId: string;
        level: "not_started" | "learning" | "familiar" | "proficient" | "mastered";
        score: number;
        totalAttempts: number;
        correctAttempts: number;
        distinctQuestionTypes: number;
        delayedCorrectReviews: number;
        currentRetention: number;
        lastAttemptAt: string | null;
      }
    >
  >,
  Expect<
    Equal<
      Shape<StudySessionRecord>,
      {
        id: string;
        userId: string;
        date: string;
        status: "active" | "completed" | "abandoned";
        targetMinutes: 10 | 15 | 20;
        startedAt: string;
        completedAt: string | null;
        summary: SessionSummaryRecord | null;
      }
    >
  >,
  Expect<
    Equal<
      Shape<SessionTaskRecord>,
      {
        id: string;
        sessionId: string;
        userId: string;
        orderIndex: number;
        segment:
          | "warmup"
          | "confirmation"
          | "lesson"
          | "reinforcement"
          | "retry"
          | "summary";
        status: "pending" | "active" | "completed" | "skipped";
        knowledgeItemId: string | null;
        questionTemplateId: string | null;
        questionType: ExpectedQuestionType | null;
        prompt: Record<string, unknown> | null;
        answer: Record<string, unknown> | null;
        sourceTaskId: string | null;
        availableAtOrder: number | null;
        result: SessionTaskResult | null;
        completedAt: string | null;
      }
    >
  >,
  Expect<
    Equal<
      Shape<SessionSummaryRecord>,
      {
        completedTaskCount: number;
        correctCount: number;
        incorrectCount: number;
        practicedItemIds: string[];
        weakItemIds: string[];
        retryTaskCount: number;
        nextAction: string;
      }
    >
  >,
];

describe("learning core types", () => {
  it("maps mastery levels to stable ranks", () => {
    const levels: MasteryLevel[] = [
      "not_started",
      "learning",
      "familiar",
      "proficient",
      "mastered",
    ];

    expect(levels.map((level) => masteryRank[level])).toEqual([0, 1, 2, 3, 4]);
  });

  it("supports the initial question types", () => {
    const questionTypes = [
      "multiple_choice",
      "typed_recall",
      "kana_spelling",
      "sentence_order",
      "grammar_gap",
      "kanji_reading",
      "audio_choice",
      "kana_pair",
      "speaking_self_rating",
    ] satisfies ExpectedQuestionType[];

    expect(new Set(questionTypes).size).toBe(9);
  });
});
