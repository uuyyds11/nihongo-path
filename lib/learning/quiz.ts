export interface QuizAnswerInput {
  questionId: string;
  selectedAnswer: string;
  correctAnswer: string;
}

export interface QuizScore {
  score: number;
  totalQuestions: number;
  mistakes: string[];
}

export function scoreQuiz(answers: QuizAnswerInput[]): QuizScore {
  const mistakes = answers
    .filter((answer) => answer.selectedAnswer !== answer.correctAnswer)
    .map((answer) => answer.questionId);

  return {
    score: answers.length - mistakes.length,
    totalQuestions: answers.length,
    mistakes,
  };
}
