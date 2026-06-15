import type { CurriculumCourseCode } from "@/lib/curriculum/types";
import type {
  LearningLevel,
  PlacementAnswerRecord,
  PlacementResult,
  PlacementSkill,
  PlacementSkillResult,
} from "@/lib/placement/types";

const levelOrder: readonly LearningLevel[] = [
  "kana",
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
];
const skillOrder: readonly PlacementSkill[] = [
  "kana",
  "vocabulary",
  "kanji",
  "grammar",
  "reading",
];
const courseOrder: readonly CurriculumCourseCode[] = [
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
];

export function summarizePlacementSkills(
  answers: PlacementAnswerRecord[],
): PlacementSkillResult[] {
  return skillOrder.map((skill) => {
    const skillAnswers = answers.filter((answer) => answer.skill === skill);
    const successful = skillAnswers.filter(
      (answer) => answer.isCorrect && !answer.uncertain,
    );
    const highestStableLevel =
      successful
        .map((answer) => answer.level)
        .sort((left, right) => rank(right) - rank(left))[0] ?? "kana";
    const lastTwo = skillAnswers.slice(-2);

    return {
      skill,
      highestStableLevel,
      answeredCount: skillAnswers.length,
      correctCount: successful.length,
      stoppedAfterFailures:
        lastTwo.length === 2 &&
        lastTwo.every((answer) => !answer.isCorrect || answer.uncertain),
    };
  });
}

export function recommendPlacement(input: {
  skillLevels: Record<PlacementSkill, LearningLevel>;
  answeredCount: number;
  topicIdsByLevel: Partial<Record<CurriculumCourseCode, string>>;
  skills?: PlacementSkillResult[];
}): PlacementResult {
  const coreRanks = [
    rank(input.skillLevels.vocabulary),
    rank(input.skillLevels.grammar),
    rank(input.skillLevels.reading),
  ];
  let recommendedRank = Math.min(...coreRanks);

  if (rank(input.skillLevels.kana) === 0) {
    recommendedRank = 0;
  }

  const recommendedLevel = levelOrder[recommendedRank] ?? "kana";
  const courseLevel =
    recommendedLevel === "kana" ? null : recommendedLevel;
  const pendingCourseCodes =
    courseLevel === null
      ? []
      : courseOrder.filter(
          (courseCode) => rank(courseCode) < rank(courseLevel),
        );

  return {
    recommendedLevel,
    recommendedTopicId:
      courseLevel === null
        ? null
        : (input.topicIdsByLevel[courseLevel] ?? null),
    confidence:
      input.answeredCount < 15
        ? "low"
        : input.answeredCount <= 20
          ? "medium"
          : "high",
    skills:
      input.skills ??
      skillOrder.map((skill) => ({
        skill,
        highestStableLevel: input.skillLevels[skill],
        answeredCount: 0,
        correctCount: 0,
        stoppedAfterFailures: false,
      })),
    pendingCourseCodes,
  };
}

function rank(level: LearningLevel): number {
  return levelOrder.indexOf(level);
}
