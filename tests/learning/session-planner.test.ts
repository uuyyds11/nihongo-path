import { describe, expect, it } from "vitest";
import { kanaCoreSeed } from "@/lib/content/kana-learning-core";
import { planDailySession } from "@/lib/learning/session-planner";
import type { DailyGoalMinutes, QuestionTemplateRecord } from "@/lib/learning/core-types";

function templatesByItemId() {
  const map = new Map<string, QuestionTemplateRecord[]>();

  for (const template of kanaCoreSeed.questionTemplates) {
    const existing = map.get(template.primaryKnowledgeItemId) ?? [];
    existing.push(template);
    map.set(template.primaryKnowledgeItemId, existing);
  }

  return map;
}

function plan(targetMinutes: DailyGoalMinutes, dueItemIds: string[] = [], weakItemIds: string[] = []) {
  return planDailySession({
    sessionId: "session-1",
    userId: "user-1",
    targetMinutes,
    date: "2026-06-10",
    now: "2026-06-10T09:00:00.000Z",
    dueItemIds,
    weakItemIds,
    confirmationItemIds: [],
    nextLessonItemIds: kanaCoreSeed.knowledgeItems.slice(0, 20).map((item) => item.id),
    knowledgeItems: kanaCoreSeed.knowledgeItems.slice(0, 20),
    questionTemplatesByItemId: templatesByItemId(),
  });
}

describe("planDailySession", () => {
  it("builds a balanced 15 minute plan with warmup, lesson, reinforcement, and summary", () => {
    const tasks = plan(15, ["kana-a"], ["kana-i"]);

    expect(tasks.map((task) => task.segment)).toContain("warmup");
    expect(tasks.map((task) => task.segment)).toContain("lesson");
    expect(tasks.map((task) => task.segment)).toContain("reinforcement");
    expect(tasks.at(-1)).toMatchObject({ segment: "summary", status: "pending" });
  });

  it("places due review before lesson tasks", () => {
    const tasks = plan(15, ["kana-a", "kana-i"]);
    const firstLessonIndex = tasks.findIndex((task) => task.segment === "lesson");
    const warmupIndexes = tasks
      .map((task, index) => ({ task, index }))
      .filter(({ task }) => task.segment === "warmup")
      .map(({ index }) => index);

    expect(firstLessonIndex).toBeGreaterThan(0);
    expect(Math.max(...warmupIndexes)).toBeLessThan(firstLessonIndex);
    expect(tasks[0]?.knowledgeItemId).toBe("kana-a");
  });

  it("creates a review-only plan when review pressure consumes the budget", () => {
    const dueIds = kanaCoreSeed.knowledgeItems.slice(0, 20).map((item) => item.id);
    const tasks = plan(10, dueIds);
    const questionTasks = tasks.filter((task) => task.segment !== "summary");

    expect(questionTasks.every((task) => task.segment === "warmup")).toBe(true);
    expect(tasks.at(-1)?.segment).toBe("summary");
  });

  it("creates fewer question tasks for 10 minutes than 20 minutes", () => {
    const shortPlan = plan(10);
    const longPlan = plan(20);
    const shortQuestionCount = shortPlan.filter((task) => task.segment !== "summary").length;
    const longQuestionCount = longPlan.filter((task) => task.segment !== "summary").length;

    expect(shortQuestionCount).toBeLessThan(longQuestionCount);
  });

  it("creates question tasks with stable item and template fields", () => {
    const tasks = plan(15);
    const questionTask = tasks.find((task) => task.segment !== "summary");

    expect(questionTask).toMatchObject({
      sessionId: "session-1",
      userId: "user-1",
      status: "pending",
    });
    expect(questionTask?.knowledgeItemId).toMatch(/^kana-/);
    expect(questionTask?.questionTemplateId).toContain(questionTask?.knowledgeItemId);
    expect(questionTask?.questionType).toBeTruthy();
    expect(questionTask?.prompt).toEqual(expect.any(Object));
    expect(questionTask?.answer).toEqual(expect.any(Object));
  });

  it("keeps new lesson work inside the ordered next lesson", () => {
    const nextLessonItemIds = ["kana-u", "kana-e"];
    const tasks = planDailySession({
      sessionId: "session-lesson",
      userId: "user-1",
      targetMinutes: 15,
      date: "2026-06-10",
      now: "2026-06-10T09:00:00.000Z",
      dueItemIds: [],
      weakItemIds: [],
      confirmationItemIds: [],
      nextLessonItemIds,
      knowledgeItems: kanaCoreSeed.knowledgeItems.slice(0, 20),
      questionTemplatesByItemId: templatesByItemId(),
    });
    const lessonItemIds = tasks
      .filter((task) => task.segment === "lesson")
      .map((task) => task.knowledgeItemId);

    expect(lessonItemIds).toEqual(nextLessonItemIds);
    expect(
      tasks
        .filter((task) => task.segment === "reinforcement")
        .every((task) => nextLessonItemIds.includes(task.knowledgeItemId ?? "")),
    ).toBe(true);
  });

  it.each([
    [10, 1],
    [15, 2],
    [20, 3],
  ] as const)("limits confirmation tasks for %i minutes", (targetMinutes, maximum) => {
    const tasks = planDailySession({
      sessionId: "session-confirmation",
      userId: "user-1",
      targetMinutes,
      date: "2026-06-10",
      now: "2026-06-10T09:00:00.000Z",
      dueItemIds: [],
      weakItemIds: [],
      confirmationItemIds: ["kana-a", "kana-i", "kana-u", "kana-e"],
      nextLessonItemIds: [],
      knowledgeItems: kanaCoreSeed.knowledgeItems.slice(0, 20),
      questionTemplatesByItemId: templatesByItemId(),
    });

    expect(
      tasks.filter((task) => task.segment === "confirmation").length,
    ).toBeLessThanOrEqual(maximum);
  });
});
