export type CurriculumCourseCode = "n5" | "n4";
export type UnlockTopicState = "completed" | "current" | "in_progress" | "locked";

export interface CourseTopicEvidence {
  courseCode: CurriculumCourseCode;
  code: string;
  orderIndex: number;
  itemCount: number;
  startedItemCount: number;
  completedItemCount: number;
}

export function isTopicComplete(topic: CourseTopicEvidence): boolean {
  return topic.itemCount > 0 && topic.completedItemCount === topic.itemCount;
}

export function buildCourseUnlockState(input: {
  kanaComplete: boolean;
  topics: CourseTopicEvidence[];
}) {
  const n5 = input.topics.filter((topic) => topic.courseCode === "n5");
  const n4 = input.topics
    .filter((topic) => topic.courseCode === "n4")
    .sort((left, right) => left.orderIndex - right.orderIndex);
  const n4Unlocked =
    input.kanaComplete &&
    n5.length > 0 &&
    n5.every(isTopicComplete);
  const topicStates: Record<string, UnlockTopicState> = {};
  let previousComplete = n4Unlocked;

  for (const topic of n4) {
    const complete = isTopicComplete(topic);
    if (!n4Unlocked) {
      topicStates[topic.code] = "locked";
    } else if (complete) {
      topicStates[topic.code] = "completed";
    } else if (!previousComplete) {
      topicStates[topic.code] = "locked";
    } else {
      topicStates[topic.code] =
        topic.startedItemCount > 0 ? "in_progress" : "current";
    }
    previousComplete = n4Unlocked && previousComplete && complete;
  }

  return { n4Unlocked, topicStates };
}
