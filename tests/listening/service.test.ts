import { describe, expect, it, vi } from "vitest";
import { createListeningServiceForTests } from "@/lib/listening/service";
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
  transcript: "今日は学校へ行きます。",
  summary: "去学校。",
  focus: "听清时间和动作。",
  sentences: ["今日は学校へ行きます。"],
  difficulty: 1,
  audioPath: "/audio/listening/listening-test.mp3",
};

function progress(overrides: Partial<ListeningProgressRecord> = {}): ListeningProgressRecord {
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
    updatedAt: "2026-06-15T12:00:00.000Z",
    ...overrides,
  };
}

function setup(options: { claimed?: boolean; current?: ListeningProgressRecord } = {}) {
  const connection = {};
  const repository = {
    claimListeningEvent: vi.fn().mockResolvedValue(options.claimed ?? true),
    getListeningProgress: vi.fn().mockResolvedValue(options.current ?? progress()),
    listListeningProgress: vi.fn().mockResolvedValue(
      options.current ? [options.current] : [],
    ),
    recordDictationProgress: vi.fn().mockResolvedValue(undefined),
    recordListeningEvent: vi.fn().mockResolvedValue(undefined),
    recordShadowingProgress: vi.fn().mockResolvedValue(undefined),
  };
  const submitAnswer = vi.fn(async (_input, submitOptions) => {
    await submitOptions?.afterPersist?.(connection, {});
    return { duplicate: false, isCorrect: true };
  });
  const service = createListeningServiceForTests({
    repository,
    transaction: async (work) => work(connection),
    submitAnswer: submitAnswer as never,
    catalog: [track],
    evaluateDictation: (_expected, submitted) => ({
      expected: track.transcript,
      submitted,
      normalizedExpected: track.transcript,
      normalizedSubmitted: submitted,
      distance: 0,
      score: 0.92,
      rating: "steady",
      message: "听写稳定，可以进入跟读。",
    }),
    now: () => new Date("2026-06-15T12:00:00.000Z"),
  });
  return { repository, service, submitAnswer };
}

describe("listening service", () => {
  it("merges catalog tracks with empty progress", async () => {
    const { service } = setup();
    const result = await service.getLibrary({ userId: "local-user" });
    expect(result).toHaveLength(1);
    expect(result[0]?.progress.playCount).toBe(0);
  });

  it("does not count a duplicate playback event twice", async () => {
    const { repository, service } = setup({ claimed: false });
    const result = await service.recordEvent({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      eventType: "play",
      idempotencyKey: "event-1",
    });
    expect(result.duplicate).toBe(true);
    expect(repository.recordListeningEvent).not.toHaveBeenCalled();
  });

  it("sends stable dictation evidence to FSRS and persists the raw score", async () => {
    const { repository, service, submitAnswer } = setup();
    const result = await service.submitDictation({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      submitted: track.transcript,
      responseTimeMs: 1200,
      idempotencyKey: "dictation-1",
    });
    expect(result.dictation.score).toBe(0.92);
    expect(submitAnswer.mock.calls[0]?.[0]).toMatchObject({
      questionType: "typed_recall",
      phase: "free_practice",
      evaluation: { source: "legacy_client", isCorrect: true },
    });
    expect(repository.recordDictationProgress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ score: 0.92 }),
    );
  });

  it("records shadowing self-rating as speaking evidence", async () => {
    const { repository, service, submitAnswer } = setup();
    await service.submitShadowing({
      userId: "local-user",
      knowledgeItemId: track.knowledgeItemId,
      status: "needs_practice",
      responseTimeMs: 8000,
      idempotencyKey: "shadowing-1",
    });
    expect(submitAnswer.mock.calls[0]?.[0]).toMatchObject({
      questionType: "speaking_self_rating",
      evaluation: { isCorrect: false },
    });
    expect(repository.recordShadowingProgress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ status: "needs_practice" }),
    );
  });
});
