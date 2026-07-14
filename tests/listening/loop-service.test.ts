import { describe, expect, it, vi } from "vitest";
import { createListeningLoopServiceForTests } from "@/lib/listening/loop-service";
import type {
  ListeningProgressRecord,
  ListeningTrack,
} from "@/lib/listening/types";

const track: ListeningTrack = {
  knowledgeItemId: "listening-test",
  topicId: "topic-test",
  topicCode: "test",
  topicTitle: "测试主题",
  level: "n5",
  title: "测试听力",
  transcript: "今日は学校へ行きます。明日は家で勉強します。",
  summary: "今天去学校，明天在家学习。",
  focus: "听清时间和动作。",
  sentences: ["今日は学校へ行きます。", "明日は家で勉強します。"],
  difficulty: 1,
  audioPath: "/audio/listening/listening-test.mp3",
};

function progress(
  overrides: Partial<ListeningProgressRecord> = {},
): ListeningProgressRecord {
  return {
    userId: "local-user",
    knowledgeItemId: track.knowledgeItemId,
    playCount: 0,
    slowPlayCount: 0,
    transcriptRevealCount: 0,
    dictationAttemptCount: 0,
    dictationBestScore: 0,
    shadowingAttemptCount: 0,
    shadowingStatus: "unseen",
    completedSessionCount: 0,
    loopStatus: "not_started",
    loopStage: "initial",
    loopPhase: "blind_listening",
    currentSentenceIndex: 0,
    difficultyRating: null,
    loopCycle: 1,
    loopStageStartedAt: null,
    nextLoopReviewAt: null,
    loopCompletedAt: null,
    lastPracticedAt: null,
    updatedAt: "1970-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function setup(input: {
  current?: ListeningProgressRecord;
  claimed?: boolean;
  now?: string;
} = {}) {
  let current = input.current ?? progress();
  const repository = {
    claimListeningLoopEvent: vi.fn().mockResolvedValue(input.claimed ?? true),
    ensureListeningProgress: vi.fn().mockResolvedValue(undefined),
    getListeningProgressForUpdate: vi.fn(async () => current),
    getListeningProgress: vi.fn(async () => current),
    saveListeningLoopProgress: vi.fn(async (_connection, next) => {
      current = next;
    }),
    insertListeningLoopStageCompletion: vi.fn().mockResolvedValue(undefined),
    listPriorityListeningProgress: vi.fn(async () => current),
  };
  const service = createListeningLoopServiceForTests({
    repository,
    transaction: async (work) => work({}),
    catalog: [track],
    now: () => new Date(input.now ?? "2026-07-14T08:00:00.000Z"),
  });
  return { repository, service, read: () => current };
}

describe("listening loop service", () => {
  it("从盲听开始初学", async () => {
    const { service } = setup();
    const result = await service.applyAction({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      action: "start_stage",
      value: undefined,
      idempotencyKey: "loop-start",
    });

    expect(result.progress).toMatchObject({
      loopStatus: "in_progress",
      loopStage: "initial",
      loopPhase: "blind_listening",
      loopStageStartedAt: "2026-07-14T08:00:00.000Z",
    });
  });

  it("要求初学盲听先完成难度自评", async () => {
    const { service } = setup({
      current: progress({
        loopStatus: "in_progress",
        loopStageStartedAt: "2026-07-14T07:00:00.000Z",
      }),
    });

    await expect(
      service.applyAction({
        userId: "local-user",
        knowledgeItemId: track.knowledgeItemId,
        action: "advance_phase",
        value: undefined,
        idempotencyKey: "loop-advance",
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("完成初学复述后安排四小时后的当天巩固", async () => {
    const { repository, service } = setup({
      current: progress({
        loopStatus: "in_progress",
        loopStage: "initial",
        loopPhase: "retelling",
        difficultyRating: "suitable",
        loopStageStartedAt: "2026-07-14T07:00:00.000Z",
      }),
    });
    const result = await service.applyAction({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      action: "advance_phase",
      value: undefined,
      idempotencyKey: "loop-complete-initial",
    });

    expect(result.progress).toMatchObject({
      loopStatus: "scheduled",
      loopStage: "same_day",
      loopPhase: "blind_listening",
      nextLoopReviewAt: "2026-07-14T12:00:00.000Z",
      completedSessionCount: 1,
    });
    expect(repository.insertListeningLoopStageCompletion).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ loopStage: "initial" }),
    );
  });

  it("拒绝提前开始尚未到期的复习阶段", async () => {
    const { service } = setup({
      current: progress({
        loopStatus: "scheduled",
        loopStage: "same_day",
        nextLoopReviewAt: "2026-07-14T12:00:00.000Z",
      }),
    });

    await expect(
      service.applyAction({
        userId: "local-user",
        knowledgeItemId: track.knowledgeItemId,
        action: "start_stage",
        value: undefined,
        idempotencyKey: "loop-too-early",
      }),
    ).rejects.toMatchObject({
      status: 409,
      dueAt: "2026-07-14T12:00:00.000Z",
    });
  });

  it("D28 完成后通关且不再排期", async () => {
    const { service } = setup({
      current: progress({
        loopStatus: "in_progress",
        loopStage: "day_28",
        loopPhase: "retelling",
        loopStageStartedAt: "2026-07-14T07:00:00.000Z",
      }),
    });
    const result = await service.applyAction({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      action: "advance_phase",
      value: undefined,
      idempotencyKey: "loop-pass",
    });

    expect(result.progress).toMatchObject({
      loopStatus: "passed",
      nextLoopReviewAt: null,
      loopCompletedAt: "2026-07-14T08:00:00.000Z",
    });
  });

  it("只在精听阶段保存合法句子位置", async () => {
    const { service } = setup({
      current: progress({
        loopStatus: "in_progress",
        loopPhase: "intensive_listening",
        difficultyRating: "hard",
      }),
    });
    const result = await service.applyAction({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      action: "set_sentence",
      value: 1,
      idempotencyKey: "loop-sentence",
    });
    expect(result.progress.currentSentenceIndex).toBe(1);

    await expect(
      service.applyAction({
        userId: "local-user",
        knowledgeItemId: track.knowledgeItemId,
        action: "set_sentence",
        value: 2,
        idempotencyKey: "loop-sentence-invalid",
      }),
    ).rejects.toThrow("句子位置无效");
  });

  it("重复幂等键不再次保存状态", async () => {
    const { repository, service } = setup({ claimed: false });
    const result = await service.applyAction({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      action: "start_stage",
      value: undefined,
      idempotencyKey: "loop-duplicate",
    });

    expect(result.duplicate).toBe(true);
    expect(repository.saveListeningLoopProgress).not.toHaveBeenCalled();
  });
});
