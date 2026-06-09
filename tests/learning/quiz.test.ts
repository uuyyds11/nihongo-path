import { describe, expect, it } from "vitest";
import { scoreQuiz } from "@/lib/learning/quiz";

describe("scoreQuiz", () => {
  it("scores selected answers and returns mistakes", () => {
    const result = scoreQuiz([
      { questionId: "q1", selectedAnswer: "a", correctAnswer: "a" },
      { questionId: "q2", selectedAnswer: "ka", correctAnswer: "ki" }
    ]);

    expect(result.score).toBe(1);
    expect(result.totalQuestions).toBe(2);
    expect(result.mistakes).toEqual(["q2"]);
  });
});
