import type {
  AnswerEvidence,
  MasteryEvidence,
  MasteryLevel,
  MasteryStateRecord,
  QuestionType,
} from "@/lib/learning/core-types";
import { masteryRank } from "@/lib/learning/core-types";

export interface MasteryEvidenceInput extends MasteryEvidence {
  consecutiveFailures?: number;
}

export interface MasteryAnswerEvent {
  questionType: QuestionType;
  phase: AnswerEvidence["phase"];
  isCorrect: boolean;
  occurredAt: string;
  consecutiveFailures?: number;
}

export function calculateMasteryScore(evidence: MasteryEvidence): number {
  const accuracy =
    evidence.totalAttempts <= 0
      ? 0
      : clampRatio(evidence.correctAttempts / evidence.totalAttempts);
  const questionTypeBreadth = clampRatio(evidence.distinctQuestionTypes / 2);
  const delayedReviewEvidence = clampRatio(evidence.delayedCorrectReviews / 3);
  const retention = clampRatio(evidence.currentRetention);

  return clampRatio(
    accuracy * 0.45 +
      questionTypeBreadth * 0.2 +
      delayedReviewEvidence * 0.2 +
      retention * 0.15,
  );
}

export function deriveMasteryLevel(
  evidence: MasteryEvidenceInput,
  previousLevel: MasteryLevel,
): MasteryLevel {
  if (shouldRegressToLearning(evidence, previousLevel)) {
    return "learning";
  }

  const score = calculateMasteryScore(evidence);

  switch (previousLevel) {
    case "not_started":
      return evidence.totalAttempts > 0 ? "learning" : "not_started";
    case "learning":
      return score >= 0.55 && evidence.totalAttempts >= 3 ? "familiar" : "learning";
    case "familiar":
      return score >= 0.72 &&
        evidence.distinctQuestionTypes >= 2 &&
        evidence.delayedCorrectReviews >= 1
        ? "proficient"
        : "familiar";
    case "proficient":
      return score >= 0.85 &&
        evidence.distinctQuestionTypes >= 2 &&
        evidence.delayedCorrectReviews >= 3 &&
        evidence.currentRetention >= 0.85
        ? "mastered"
        : "proficient";
    case "mastered":
      return "mastered";
  }
}

export function applyAnswerToMastery(
  previousState: MasteryStateRecord,
  answerEvent: MasteryAnswerEvent,
  currentRetention: number,
): MasteryStateRecord {
  const nextEvidence: MasteryEvidence = {
    totalAttempts: previousState.totalAttempts + 1,
    correctAttempts: previousState.correctAttempts + (answerEvent.isCorrect ? 1 : 0),
    distinctQuestionTypes: nextDistinctQuestionTypes(previousState, answerEvent),
    delayedCorrectReviews:
      previousState.delayedCorrectReviews +
      (answerEvent.isCorrect && answerEvent.phase === "review" ? 1 : 0),
    currentRetention: clampRatio(currentRetention),
    lastAttemptAt: answerEvent.occurredAt,
  };
  const transitionEvidence: MasteryEvidenceInput = {
    ...nextEvidence,
    consecutiveFailures: answerEvent.consecutiveFailures,
  };

  return {
    ...previousState,
    ...nextEvidence,
    level: deriveMasteryLevel(transitionEvidence, previousState.level),
    score: calculateMasteryScore(nextEvidence),
  };
}

function shouldRegressToLearning(
  evidence: MasteryEvidenceInput,
  previousLevel: MasteryLevel,
): boolean {
  if (masteryRank[previousLevel] <= masteryRank.learning) {
    return false;
  }

  return evidence.currentRetention < 0.45 || (evidence.consecutiveFailures ?? 0) >= 2;
}

function nextDistinctQuestionTypes(
  previousState: MasteryStateRecord,
  answerEvent: MasteryAnswerEvent,
): number {
  if (answerEvent.phase === "migration" || !answerEvent.isCorrect) {
    return Math.min(2, Math.max(0, previousState.distinctQuestionTypes));
  }

  // The state stores only a count, not the historical question-type set. Treat a
  // correct non-migration event as possible breadth until the scoring cap is met.
  return Math.min(2, Math.max(0, previousState.distinctQuestionTypes) + 1);
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}
