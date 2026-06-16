import { describe, expect, it } from "vitest";
import { buildGrowthReport } from "@/lib/growth/summary";
import type { GrowthReportInput } from "@/lib/growth/types";

function baseInput(overrides: Partial<GrowthReportInput> = {}): GrowthReportInput {
  return {
    completedStudyDates: [],
    dueReviewCount: 0,
    answerEvents: [],
    listeningProgress: [],
    outputProgress: [],
    reading: {
      documentCount: 0,
      savedItemCount: 0,
      recentSavedItemCount: 0,
      lastReadAt: null,
    },
    pronunciation: {
      practicedCount: 0,
      needsPracticeCount: 0,
      lastPracticedAt: null,
    },
    ...overrides,
  };
}

describe("buildGrowthReport", () => {
  const now = new Date("2026-06-16T10:00:00.000Z");

  it("returns useful defaults when there is no learning evidence", () => {
    const report = buildGrowthReport(baseInput(), now);

    expect(report.weekStart).toBe("2026-06-10");
    expect(report.weekEnd).toBe("2026-06-16");
    expect(report.activity).toHaveLength(7);
    expect(report.overview.completedDays).toBe(0);
    expect(report.nextActions.at(-1)?.href).toBe("/today");
    expect(report.statusDraft).toContain("本周我完成了 0 天学习");
  });

  it("orders the seven-day activity range and marks completed dates", () => {
    const report = buildGrowthReport(
      baseInput({
        completedStudyDates: ["2026-06-14", "2026-06-15", "2026-06-16"],
        answerEvents: [
          { occurredAt: "2026-06-15T08:00:00.000Z", isCorrect: true },
          { occurredAt: "2026-06-16T08:00:00.000Z", isCorrect: false },
        ],
      }),
      now,
    );

    expect(report.activity.map((day) => day.date)).toEqual([
      "2026-06-10",
      "2026-06-11",
      "2026-06-12",
      "2026-06-13",
      "2026-06-14",
      "2026-06-15",
      "2026-06-16",
    ]);
    expect(report.overview.completedDays).toBe(3);
    expect(report.overview.studyStreak).toBe(3);
    expect(report.activity.find((day) => day.date === "2026-06-16")?.skills).toContain("review");
  });

  it("prioritizes due reviews, low dictation, and blocked output as weak points", () => {
    const report = buildGrowthReport(
      baseInput({
        dueReviewCount: 18,
        listeningProgress: [
          {
            knowledgeItemId: "listening-n5-greeting",
            playCount: 2,
            slowPlayCount: 1,
            dictationAttemptCount: 2,
            dictationBestScore: 42,
            shadowingAttemptCount: 1,
            shadowingStatus: "rough",
            lastPracticedAt: "2026-06-16T08:00:00.000Z",
          },
        ],
        outputProgress: [
          {
            taskId: "output-n5-retell",
            level: "n5",
            taskType: "retell",
            practiceCount: 1,
            completionCount: 1,
            lastSelfRating: "needs_practice",
            status: "learning",
            lastPracticedAt: "2026-06-16T09:00:00.000Z",
          },
        ],
      }),
      now,
    );

    expect(report.weakPoints[0]?.id).toBe("due-review");
    expect(report.weakPoints.map((item) => item.id)).toContain(
      "listening-dictation-listening-n5-greeting",
    );
    expect(report.weakPoints.map((item) => item.id)).toContain("output-output-n5-retell");
    expect(report.nextActions[0]?.href).toBe("/review");
  });

  it("summarizes touched skills in the weekly status draft", () => {
    const report = buildGrowthReport(
      baseInput({
        completedStudyDates: ["2026-06-16"],
        answerEvents: [{ occurredAt: "2026-06-16T08:00:00.000Z", isCorrect: true }],
        reading: {
          documentCount: 1,
          savedItemCount: 4,
          recentSavedItemCount: 2,
          lastReadAt: "2026-06-16T09:00:00.000Z",
        },
        pronunciation: {
          practicedCount: 3,
          needsPracticeCount: 1,
          lastPracticedAt: "2026-06-16T09:30:00.000Z",
        },
      }),
      now,
    );

    expect(report.overview.touchedSkillCount).toBe(3);
    expect(report.statusDraft).toContain("复习记忆");
    expect(report.statusDraft).toContain("阅读积累");
    expect(report.statusDraft).toContain("发音跟读");
  });
});
