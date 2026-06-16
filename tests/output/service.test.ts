import { describe, expect, it, vi } from "vitest";
import { createOutputServiceForTests } from "@/lib/output/service";
import type {
  OutputProgressRecord,
  OutputTask,
} from "@/lib/output/types";

const task: OutputTask = {
  id: "output-test-retell",
  level: "n5",
  topicId: "topic-test",
  topicCode: "test",
  topicTitle: "测试主题",
  title: "测试复述",
  scenario: "围绕测试主题复述。",
  sourceType: "curriculum_listening",
  sourceId: "listening-test",
  taskType: "retell",
  prompt: "先口头复述，再写一句。",
  keywords: ["学校", "行きます"],
  targetPatterns: ["〜ます"],
  sampleAnswer: "今日は学校へ行きます。",
  coachingNotes: ["先说人物和动作。"],
  relatedKnowledgeItemIds: ["listening-test"],
  difficulty: 1,
};

function progress(overrides: Partial<OutputProgressRecord> = {}): OutputProgressRecord {
  return {
    userId: "local-user",
    taskId: task.id,
    level: task.level,
    taskType: task.taskType,
    sourceType: task.sourceType,
    sourceId: task.sourceId,
    practiceCount: 0,
    completionCount: 0,
    hintRevealCount: 0,
    sampleRevealCount: 0,
    lastSubmission: null,
    lastSelfRating: null,
    status: "new",
    lastPracticedAt: null,
    updatedAt: "2026-06-16T12:00:00.000Z",
    ...overrides,
  };
}

function setup(options: { claimed?: boolean; current?: OutputProgressRecord } = {}) {
  const connection = {};
  const repository = {
    claimOutputEvent: vi.fn().mockResolvedValue(options.claimed ?? true),
    getOutputProgress: vi.fn().mockResolvedValue(options.current ?? progress()),
    listOutputProgress: vi.fn().mockResolvedValue(options.current ? [options.current] : []),
    recordOutputEvent: vi.fn().mockResolvedValue(undefined),
    recordOutputSubmission: vi.fn().mockResolvedValue(undefined),
    recordOutputSelfRating: vi.fn().mockResolvedValue(undefined),
  };
  const submitAnswer = vi.fn(async (_input, submitOptions) => {
    await submitOptions?.afterPersist?.(connection, {});
    return { duplicate: false, isCorrect: true };
  });
  const service = createOutputServiceForTests({
    repository,
    transaction: async (work) => work(connection),
    submitAnswer: submitAnswer as never,
    catalog: [task],
    evaluateSubmission: (_task, submitted) => ({
      normalizedSubmitted: submitted,
      charCount: submitted.length,
      minLength: 6,
      matchedKeywords: ["学校"],
      missingKeywords: [],
      rating: "pass",
      accepted: true,
      message: "可以进入对照修正。",
    }),
    now: () => new Date("2026-06-16T12:00:00.000Z"),
  });
  return { repository, service, submitAnswer };
}

describe("output service", () => {
  it("merges catalog tasks with empty progress", async () => {
    const { service } = setup();
    const result = await service.getLibrary({ userId: "local-user" });
    expect(result).toHaveLength(1);
    expect(result[0]?.progress.practiceCount).toBe(0);
  });

  it("does not count a duplicate event twice", async () => {
    const { repository, service } = setup({ claimed: false });
    const result = await service.recordEvent({
      userId: "local-user",
      taskId: task.id,
      eventType: "reveal_hint",
      idempotencyKey: "event-1",
    });
    expect(result.duplicate).toBe(true);
    expect(repository.recordOutputEvent).not.toHaveBeenCalled();
  });

  it("submits text output into typed recall evidence and persists progress", async () => {
    const { repository, service, submitAnswer } = setup();
    const result = await service.submitPractice({
      userId: "local-user",
      taskId: task.id,
      submitted: "今日は学校へ行きます。",
      responseTimeMs: 1200,
      idempotencyKey: "submit-1",
    });
    expect(result.evaluation.rating).toBe("pass");
    expect(submitAnswer.mock.calls[0]?.[0]).toMatchObject({
      questionType: "typed_recall",
      phase: "free_practice",
      evaluation: { source: "legacy_client", isCorrect: true },
    });
    expect(repository.recordOutputSubmission).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ status: "steady" }),
    );
  });

  it("records self rating as speaking evidence", async () => {
    const { repository, service, submitAnswer } = setup();
    await service.submitSelfRating({
      userId: "local-user",
      taskId: task.id,
      rating: "needs_practice",
      responseTimeMs: 1800,
      idempotencyKey: "rating-1",
    });
    expect(submitAnswer.mock.calls[0]?.[0]).toMatchObject({
      questionType: "speaking_self_rating",
      evaluation: { isCorrect: false },
    });
    expect(repository.recordOutputSelfRating).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ status: "needs_practice" }),
    );
  });
});
