import type {
  PlacementAnswerRecord,
  PlacementQuestion,
  PlacementSkill,
} from "@/lib/placement/types";

const skillOrder: readonly PlacementSkill[] = [
  "kana",
  "vocabulary",
  "kanji",
  "grammar",
  "reading",
];

const maximumQuestionCount = 25;

export function selectNextPlacementQuestion(
  questions: PlacementQuestion[],
  answers: PlacementAnswerRecord[],
): PlacementQuestion | null {
  const skill = questions[0]?.skill;
  if (!skill) return null;

  const skillAnswers = answers.filter((answer) => answer.skill === skill);
  if (hasStoppedAfterFailures(skillAnswers)) return null;

  const answeredIds = new Set(
    skillAnswers.map((answer) => answer.questionTemplateId),
  );
  return (
    [...questions]
      .filter(
        (question) =>
          question.skill === skill &&
          !answeredIds.has(question.questionTemplateId),
      )
      .sort(
        (left, right) =>
          left.difficulty - right.difficulty ||
          left.questionTemplateId.localeCompare(right.questionTemplateId),
      )[0] ?? null
  );
}

export function selectNextAcrossSkills(
  questions: PlacementQuestion[],
  answers: PlacementAnswerRecord[],
): PlacementQuestion | null {
  if (answers.length >= maximumQuestionCount) return null;

  const candidates = skillOrder
    .map((skill) => {
      const skillQuestions = questions.filter(
        (question) => question.skill === skill,
      );
      const skillAnswers = answers.filter((answer) => answer.skill === skill);
      return {
        skill,
        answerCount: skillAnswers.length,
        question: selectNextPlacementQuestion(skillQuestions, skillAnswers),
      };
    })
    .filter(
      (
        candidate,
      ): candidate is {
        skill: PlacementSkill;
        answerCount: number;
        question: PlacementQuestion;
      } => candidate.question !== null,
    )
    .sort(
      (left, right) =>
        left.answerCount - right.answerCount ||
        skillOrder.indexOf(left.skill) - skillOrder.indexOf(right.skill),
    );

  return candidates[0]?.question ?? null;
}

function hasStoppedAfterFailures(answers: PlacementAnswerRecord[]): boolean {
  const lastTwo = answers.slice(-2);
  return (
    lastTwo.length === 2 &&
    lastTwo.every((answer) => !answer.isCorrect || answer.uncertain)
  );
}
