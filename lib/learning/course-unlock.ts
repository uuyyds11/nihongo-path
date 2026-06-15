import type { CurriculumCourseCode } from "@/lib/curriculum/types";

export type UnlockTopicState = "completed" | "current" | "in_progress" | "locked";

export interface CourseTopicEvidence {
  courseCode: CurriculumCourseCode;
  code: string;
  orderIndex: number;
  itemCount: number;
  startedItemCount: number;
  completedItemCount: number;
}

export const jlptCourseOrder: readonly CurriculumCourseCode[] = [
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
];

export function isTopicComplete(topic: CourseTopicEvidence): boolean {
  return topic.itemCount > 0 && topic.completedItemCount === topic.itemCount;
}

export function buildCourseUnlockState(input: {
  kanaComplete: boolean;
  topics: CourseTopicEvidence[];
}) {
  const courseUnlocked = {} as Record<CurriculumCourseCode, boolean>;
  const courseComplete = {} as Record<CurriculumCourseCode, boolean>;
  const topicStates: Record<string, UnlockTopicState> = {};
  let previousCourseComplete = input.kanaComplete;

  for (const courseCode of jlptCourseOrder) {
    const courseTopics = input.topics
      .filter((topic) => topic.courseCode === courseCode)
      .sort((left, right) => left.orderIndex - right.orderIndex);
    const unlocked = previousCourseComplete;
    courseUnlocked[courseCode] = unlocked;
    let previousTopicComplete = unlocked;

    for (const topic of courseTopics) {
      const complete = isTopicComplete(topic);
      if (!unlocked || !previousTopicComplete) {
        topicStates[topic.code] = "locked";
      } else if (complete) {
        topicStates[topic.code] = "completed";
      } else {
        topicStates[topic.code] =
          topic.startedItemCount > 0 ? "in_progress" : "current";
      }
      previousTopicComplete = previousTopicComplete && complete;
    }

    const complete =
      unlocked && courseTopics.length > 0 && courseTopics.every(isTopicComplete);
    courseComplete[courseCode] = complete;
    previousCourseComplete = complete;
  }

  return {
    courseUnlocked,
    courseComplete,
    topicStates,
    n4Unlocked: courseUnlocked.n4,
  };
}
