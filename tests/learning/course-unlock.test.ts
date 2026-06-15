import { describe, expect, it } from "vitest";
import {
  buildCourseUnlockState,
  type CourseTopicEvidence,
} from "@/lib/learning/course-unlock";

const complete = (
  courseCode: "n5" | "n4" | "n3" | "n2" | "n1",
  code: string,
  orderIndex: number,
): CourseTopicEvidence => ({
  courseCode,
  code,
  orderIndex,
  itemCount: 10,
  startedItemCount: 10,
  completedItemCount: 10,
});

describe("course unlock", () => {
  it("keeps N4 locked until every N5 topic is complete", () => {
    const state = buildCourseUnlockState({
      kanaComplete: true,
      topics: [
        complete("n5", "greetings-self-introduction", 1),
        complete("n5", "numbers-time", 2),
        { ...complete("n5", "family-daily-life", 3), completedItemCount: 9 },
        complete("n4", "n4-verb-forms", 1),
      ],
    });

    expect(state.n4Unlocked).toBe(false);
    expect(state.topicStates["n4-verb-forms"]).toBe("locked");
  });

  it("unlocks only the first incomplete N4 topic after N5 completion", () => {
    const state = buildCourseUnlockState({
      kanaComplete: true,
      topics: [
        complete("n5", "greetings-self-introduction", 1),
        complete("n5", "numbers-time", 2),
        complete("n5", "family-daily-life", 3),
        {
          ...complete("n4", "n4-verb-forms", 1),
          startedItemCount: 0,
          completedItemCount: 0,
        },
        {
          ...complete("n4", "n4-experiences-plans", 2),
          startedItemCount: 0,
          completedItemCount: 0,
        },
      ],
    });

    expect(state.n4Unlocked).toBe(true);
    expect(state.topicStates["n4-verb-forms"]).toBe("current");
    expect(state.topicStates["n4-experiences-plans"]).toBe("locked");
  });

  it("marks an opened N4 topic in progress without unlocking the next topic", () => {
    const state = buildCourseUnlockState({
      kanaComplete: true,
      topics: [
        complete("n5", "greetings-self-introduction", 1),
        complete("n5", "numbers-time", 2),
        complete("n5", "family-daily-life", 3),
        {
          ...complete("n4", "n4-verb-forms", 1),
          startedItemCount: 4,
          completedItemCount: 2,
        },
        {
          ...complete("n4", "n4-experiences-plans", 2),
          startedItemCount: 0,
          completedItemCount: 0,
        },
      ],
    });

    expect(state.topicStates["n4-verb-forms"]).toBe("in_progress");
    expect(state.topicStates["n4-experiences-plans"]).toBe("locked");
  });

  it("unlocks N2 and N1 only after the preceding course is complete", () => {
    const state = buildCourseUnlockState({
      kanaComplete: true,
      topics: [
        complete("n5", "n5-topic", 1),
        complete("n4", "n4-topic", 1),
        complete("n3", "n3-topic", 1),
        {
          ...complete("n2", "n2-topic", 1),
          startedItemCount: 0,
          completedItemCount: 0,
        },
        {
          ...complete("n1", "n1-topic", 1),
          startedItemCount: 0,
          completedItemCount: 0,
        },
      ],
    });

    expect(state.courseUnlocked.n2).toBe(true);
    expect(state.topicStates["n2-topic"]).toBe("current");
    expect(state.courseUnlocked.n1).toBe(false);
    expect(state.topicStates["n1-topic"]).toBe("locked");
  });
});
