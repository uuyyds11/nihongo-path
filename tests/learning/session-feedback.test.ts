import { describe, expect, it } from "vitest";
import { createAnswerFeedback, firstAcceptedAnswer } from "@/lib/learning/session-feedback";

describe("session feedback", () => {
  it("creates compact correct feedback with the first accepted answer", () => {
    expect(
      createAnswerFeedback({
        isCorrect: true,
        submittedAnswer: "a",
        answer: { accepted: ["a", "あ"] },
        willRetry: false,
      })
    ).toEqual({
      kind: "correct",
      acceptedAnswer: "a",
      message: "回答正确。",
    });
  });

  it("creates incorrect feedback with submitted answer, accepted answer, and retry state", () => {
    expect(
      createAnswerFeedback({
        isCorrect: false,
        submittedAnswer: "i",
        answer: { accepted: ["a"] },
        willRetry: true,
      })
    ).toEqual({
      kind: "incorrect",
      submittedAnswer: "i",
      acceptedAnswer: "a",
      message: "先记住正确答案，稍后会换一种形式再练一次。",
      willRetry: true,
    });
  });

  it("falls back to null when accepted answers are missing", () => {
    expect(firstAcceptedAnswer(null)).toBeNull();
    expect(firstAcceptedAnswer({ accepted: [] })).toBeNull();
    expect(firstAcceptedAnswer({ value: "a" })).toBeNull();
  });
});
