import type { AnswerEvidence, ReviewRating } from "@/lib/learning/core-types";

const normalizeAnswer = (value: unknown): string =>
  String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();

export function evaluateAnswer(
  answer: { accepted: unknown[] },
  submitted: unknown,
): { isCorrect: boolean; normalizedAnswer: string } {
  const normalizedAnswer = normalizeAnswer(submitted);
  const acceptedAnswers = new Set(answer.accepted.map(normalizeAnswer));

  return {
    isCorrect: acceptedAnswers.has(normalizedAnswer),
    normalizedAnswer,
  };
}

export function deriveReviewRating(evidence: AnswerEvidence): ReviewRating {
  if (!evidence.isCorrect || evidence.uncertain) {
    return "again";
  }

  if (evidence.usedHint || evidence.responseTimeMs > 12000) {
    return "hard";
  }

  if (
    evidence.responseTimeMs < 2500 &&
    evidence.questionDifficulty >= 1.1 &&
    evidence.phase === "review"
  ) {
    return "easy";
  }

  return "good";
}
