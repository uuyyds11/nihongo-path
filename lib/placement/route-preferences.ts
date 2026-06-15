import type { CurriculumCourseCode } from "@/lib/curriculum/types";
import type {
  LearningLevel,
  RouteConfirmationRecord,
  UserLearningPreference,
} from "@/lib/placement/types";

const courseOrder: readonly CurriculumCourseCode[] = [
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
];

export interface RouteTopic {
  id: string;
  courseCode: CurriculumCourseCode;
  orderIndex: number;
}

export function buildRouteSelection(input: {
  userId: string;
  level: LearningLevel;
  startMode: UserLearningPreference["startMode"];
  topics: RouteTopic[];
  placementAttemptId?: string | null;
  now: string;
}): {
  preference: UserLearningPreference;
  confirmations: RouteConfirmationRecord[];
} {
  const selectedTopics =
    input.level === "kana"
      ? []
      : input.topics
          .filter((topic) => topic.courseCode === input.level)
          .sort((left, right) => left.orderIndex - right.orderIndex);
  const currentTopicId = selectedTopics[0]?.id ?? null;
  const selectedRank =
    input.level === "kana" ? -1 : courseOrder.indexOf(input.level);
  const confirmations = input.topics
    .filter(
      (topic) =>
        selectedRank >= 0 &&
        courseOrder.indexOf(topic.courseCode) < selectedRank,
    )
    .sort(
      (left, right) =>
        courseOrder.indexOf(left.courseCode) -
          courseOrder.indexOf(right.courseCode) ||
        left.orderIndex - right.orderIndex,
    )
    .map(
      (topic): RouteConfirmationRecord => ({
        userId: input.userId,
        scopeType: "topic",
        scopeId: topic.id,
        status: "pending_confirmation",
        source: input.startMode === "placement" ? "placement" : "manual_skip",
        sampledItemCount: 0,
        failedItemCount: 0,
        updatedAt: input.now,
      }),
    );

  return {
    preference: {
      userId: input.userId,
      startMode: input.startMode,
      currentLevel: input.level,
      currentTopicId,
      placementAttemptId: input.placementAttemptId ?? null,
      updatedAt: input.now,
    },
    confirmations,
  };
}

export function applyConfirmationResult(
  record: RouteConfirmationRecord,
  isCorrect: boolean,
  now: string,
): RouteConfirmationRecord {
  const sampledItemCount = record.sampledItemCount + 1;
  const failedItemCount = record.failedItemCount + (isCorrect ? 0 : 1);

  return {
    ...record,
    sampledItemCount,
    failedItemCount,
    status:
      sampledItemCount >= 5 && failedItemCount === 0
        ? "confirmed"
        : "pending_confirmation",
    source: "practice",
    updatedAt: now,
  };
}
