import type { AnswerFeedbackRecord } from "@/lib/learning/core-types";

export function firstAcceptedAnswer(answer: Record<string, unknown> | null): unknown {
  const accepted = answer?.accepted;

  return Array.isArray(accepted) && accepted.length > 0 ? accepted[0] : null;
}

export function createAnswerFeedback(input: {
  isCorrect: boolean;
  submittedAnswer: unknown;
  answer: Record<string, unknown> | null;
  willRetry: boolean;
}): AnswerFeedbackRecord {
  const acceptedAnswer = firstAcceptedAnswer(input.answer);

  if (input.isCorrect) {
    return {
      kind: "correct",
      acceptedAnswer,
      message: "回答正确。",
    };
  }

  return {
    kind: "incorrect",
    submittedAnswer: input.submittedAnswer,
    acceptedAnswer,
    message: "先记住正确答案，稍后会换一种形式再练一次。",
    willRetry: input.willRetry,
  };
}
