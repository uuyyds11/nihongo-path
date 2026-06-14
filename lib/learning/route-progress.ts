import { buildCourseUnlockState, isTopicComplete } from "@/lib/learning/course-unlock";

export type RouteStageState = "completed" | "current" | "in_progress" | "locked";

export interface TopicProgressEvidence {
  courseCode: "n5" | "n4";
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  itemCount: number;
  startedItemCount: number;
  completedItemCount: number;
}

export interface DashboardRouteStage {
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  state: RouteStageState;
  completedCount?: number;
  totalCount?: number;
  progressPercent?: number;
  href?: string;
}

export function calculateStudyStreak(completedDates: string[], today: string): number {
  const dates = new Set(completedDates);
  const cursor = new Date(`${today}T00:00:00Z`);
  const todayKey = toDateKey(cursor);

  if (!dates.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!dates.has(toDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (dates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function buildEvidenceBackedRoute(input: {
  kanaCompletedCount: number;
  kanaTotalCount: number;
  kanaComplete: boolean;
  topics: TopicProgressEvidence[];
}): DashboardRouteStage[] {
  const kanaState: RouteStageState = input.kanaComplete
    ? "completed"
    : input.kanaCompletedCount > 0
      ? "current"
      : "current";
  let currentAssigned = !input.kanaComplete;
  const n5Topics = input.topics
    .filter((topic) => topic.courseCode === "n5")
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((topic): DashboardRouteStage => {
      const complete = isTopicComplete(topic);
      const hasEvidence = topic.startedItemCount > 0;
      let state: RouteStageState;

      if (complete) {
        state = "completed";
      } else if (!currentAssigned && input.kanaComplete) {
        state = "current";
        currentAssigned = true;
      } else if (hasEvidence) {
        state = "in_progress";
      } else {
        state = "locked";
      }

      return {
        code: topic.code,
        title: topic.title,
        description: topic.description,
        orderIndex: topic.orderIndex + 1,
        state,
        completedCount: topic.completedItemCount,
        totalCount: topic.itemCount,
        progressPercent:
          topic.itemCount === 0
            ? 0
            : Math.round((topic.completedItemCount / topic.itemCount) * 100),
        href: state === "locked" ? undefined : `/library/${topic.code}`,
      };
    });
  const unlock = buildCourseUnlockState({
    kanaComplete: input.kanaComplete,
    topics: input.topics,
  });
  const n4Topics = input.topics
    .filter((topic) => topic.courseCode === "n4")
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((topic): DashboardRouteStage => {
      const state = unlock.topicStates[topic.code] ?? "locked";
      return {
        code: topic.code,
        title: topic.title,
        description:
          state === "locked"
            ? unlock.n4Unlocked
              ? "完成前一主题后解锁"
              : "完成三个 N5 主题后解锁"
            : topic.description,
        orderIndex: n5Topics.length + topic.orderIndex + 1,
        state,
        completedCount: topic.completedItemCount,
        totalCount: topic.itemCount,
        progressPercent:
          topic.itemCount === 0
            ? 0
            : Math.round((topic.completedItemCount / topic.itemCount) * 100),
        href: state === "locked" ? undefined : `/library/${topic.code}`,
      };
    });

  const futureStages: DashboardRouteStage[] = ["N3", "N2", "N1"].map(
    (title, index) => ({
      code: title.toLowerCase(),
      title,
      description: "后续 JLPT 学习阶段",
      orderIndex: n5Topics.length + n4Topics.length + index + 2,
      state: "locked",
    }),
  );

  return [
    {
      code: "kana",
      title: "五十音",
      description: "平假名与片假名基础",
      orderIndex: 1,
      state: kanaState,
      completedCount: input.kanaCompletedCount,
      totalCount: input.kanaTotalCount,
      progressPercent:
        input.kanaTotalCount === 0
          ? 0
          : Math.round((input.kanaCompletedCount / input.kanaTotalCount) * 100),
      href: "/kana",
    },
    ...n5Topics,
    ...n4Topics,
    ...futureStages,
  ];
}

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
