import { describe, expect, it } from "vitest";
import { insertDelayedRetry } from "@/lib/learning/session-retry";
import type { QuestionTemplateRecord, SessionTaskRecord } from "@/lib/learning/core-types";

function template(id: string, questionType: QuestionTemplateRecord["questionType"]): QuestionTemplateRecord {
  return {
    id,
    primaryKnowledgeItemId: "kana-a",
    questionType,
    prompt: { text: id },
    answer: { accepted: ["a"] },
    explanationId: null,
    difficulty: 1,
    active: true,
  };
}

function task(orderIndex: number, overrides: Partial<SessionTaskRecord> = {}): SessionTaskRecord {
  return {
    id: `task-${orderIndex}`,
    sessionId: "session-1",
    userId: "user-1",
    orderIndex,
    segment: "lesson",
    status: "pending",
    knowledgeItemId: "kana-a",
    questionTemplateId: "kana-a-typed-recall",
    questionType: "typed_recall",
    prompt: { text: "あ" },
    answer: { accepted: ["a"] },
    sourceTaskId: null,
    availableAtOrder: null,
    result: null,
    completedAt: null,
    ...overrides,
  };
}

describe("insertDelayedRetry", () => {
  it("inserts an incorrect typed recall retry with an alternate question type", () => {
    const sourceTask = task(1);
    const result = insertDelayedRetry({
      tasks: [sourceTask, task(2), task(3), task(4), task(5, { segment: "summary" })],
      sourceTask,
      alternateTemplates: [
        template("kana-a-typed-recall", "typed_recall"),
        template("kana-a-audio-choice", "audio_choice"),
      ],
      now: "2026-06-10T09:00:00.000Z",
    });

    expect(result.retryTask).toMatchObject({
      segment: "retry",
      sourceTaskId: "task-1",
      questionTemplateId: "kana-a-audio-choice",
      questionType: "audio_choice",
      availableAtOrder: 4,
    });
    expect(result.tasks.map((item) => item.orderIndex)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("places the retry before summary when fewer than three tasks remain", () => {
    const sourceTask = task(3);
    const result = insertDelayedRetry({
      tasks: [task(1), task(2), sourceTask, task(4, { segment: "summary" })],
      sourceTask,
      alternateTemplates: [template("kana-a-kana-pair", "kana_pair")],
      now: "2026-06-10T09:00:00.000Z",
    });

    expect(result.retryTask?.orderIndex).toBe(4);
    expect(result.tasks.at(-1)).toMatchObject({ segment: "summary", orderIndex: 5 });
  });

  it("returns the unchanged task list when no alternate type exists", () => {
    const sourceTask = task(1);
    const tasks = [sourceTask, task(2, { segment: "summary" })];
    const result = insertDelayedRetry({
      tasks,
      sourceTask,
      alternateTemplates: [template("kana-a-typed-recall", "typed_recall")],
      now: "2026-06-10T09:00:00.000Z",
    });

    expect(result.retryTask).toBeNull();
    expect(result.tasks).toBe(tasks);
  });
});
