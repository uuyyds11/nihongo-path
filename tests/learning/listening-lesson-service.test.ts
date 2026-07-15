import { describe, expect, it, vi } from "vitest";
import {
  createListeningLessonServiceForTests,
} from "@/lib/learning/listening-lesson-service";
import type { ListeningLessonProgress } from "@/lib/learning/listening-lesson";

const now = "2026-07-14T08:00:00.000Z";

function progress(overrides: Partial<ListeningLessonProgress> = {}): ListeningLessonProgress {
  return {
    userId: "user-1",
    knowledgeItemId: "speaking-self-introduction",
    currentStage: "blind_listen",
    currentPhraseIndex: 0,
    stageState: {},
    startedAt: now,
    updatedAt: now,
    completedAt: null,
    ...overrides,
  };
}

function createHarness(stored?: ListeningLessonProgress) {
  let current = stored;
  const repository = {
    get: vi.fn().mockImplementation(async () => current),
    upsert: vi.fn().mockImplementation(async (_connection, value: ListeningLessonProgress) => {
      current = value;
    }),
  };
  const service = createListeningLessonServiceForTests({
    repository,
    transaction: async (work) => work({}),
    now: () => new Date(now),
  });
  return { service, repository, read: () => current };
}

describe("listening lesson service", () => {
  it("creates and persists one progress row when none exists", async () => {
    const { service, repository } = createHarness();

    const result = await service.get({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
    });

    expect(result.currentStage).toBe("blind_listen");
    expect(repository.upsert).toHaveBeenCalledOnce();
  });

  it("returns shared existing progress without replacing it", async () => {
    const existing = progress({ currentStage: "shadowing", currentPhraseIndex: 2 });
    const { service, repository } = createHarness(existing);

    await expect(service.get({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
    })).resolves.toEqual(existing);
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it("records an action against authoritative progress", async () => {
    const { service, read } = createHarness(progress());

    await service.recordAction({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
      action: {
        type: "audio_completed",
        stage: "blind_listen",
        audioId: "speaking-self-introduction-normal",
      },
    });

    expect(read()?.stageState.blindAudioCompleted).toBe(true);
  });

  it("advances one stage and keeps repeated completion idempotent", async () => {
    const ready = progress({ stageState: { blindAudioCompleted: true } });
    const { service, repository } = createHarness(ready);

    const first = await service.completeStage({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
      expectedStage: "blind_listen",
    });
    const repeated = await service.completeStage({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
      expectedStage: "blind_listen",
    });

    expect(first.currentStage).toBe("intensive_listen");
    expect(repeated).toEqual(first);
    expect(repository.upsert).toHaveBeenCalledOnce();
  });

  it("accepts final assessment only for a completed lesson", async () => {
    const { service } = createHarness(progress({ currentStage: "completed", completedAt: now }));

    await expect(service.complete({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
      assessment: "needs_practice",
    })).resolves.toMatchObject({ assessment: "needs_practice" });
  });
});
