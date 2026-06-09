import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SubmitAnswerInput } from "@/lib/learning/answer-service";
import type {
  KanaModeProgressRecord,
  MistakeRecord,
  ProgressRecord,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

const fakeConnection = { id: "same-transaction-connection" };
const submitResult = {
  eventId: "answer-1",
  duplicate: false,
  isCorrect: true,
  rating: "good",
  memory: {
    userId: "local-user",
    knowledgeItemId: "kana-a",
    dueAt: "2026-06-08T12:00:00.000Z",
    stability: 1,
    difficulty: 1,
    elapsedDays: 0,
    scheduledDays: 1,
    reps: 1,
    lapses: 0,
    learningState: "review",
    lastReviewAt: "2026-06-07T12:00:00.000Z",
    lastRating: "good",
  },
  mastery: {
    userId: "local-user",
    knowledgeItemId: "kana-a",
    level: "learning",
    score: 0.25,
    totalAttempts: 1,
    correctAttempts: 1,
    distinctQuestionTypes: 1,
    delayedCorrectReviews: 0,
    currentRetention: 0.9,
    lastAttemptAt: "2026-06-07T12:00:00.000Z",
  },
} as const;

const mocks = vi.hoisted(() => ({
  submitAnswer: vi.fn(),
  getLegacyProgressRecord: vi.fn(),
  upsertLegacyProgressRecord: vi.fn(),
  getLegacyKanaModeProgress: vi.fn(),
  upsertLegacyKanaModeProgress: vi.fn(),
  getLegacyMistakeRecord: vi.fn(),
  upsertLegacyMistakeRecord: vi.fn(),
  getLegacyPronunciationProgress: vi.fn(),
  upsertLegacyPronunciationProgress: vi.fn(),
}));

vi.mock("@/lib/learning/answer-service", () => ({
  submitAnswer: mocks.submitAnswer,
}));

vi.mock("@/lib/db/repositories/legacy-kana", () => ({
  getLegacyProgressRecord: mocks.getLegacyProgressRecord,
  upsertLegacyProgressRecord: mocks.upsertLegacyProgressRecord,
  getLegacyKanaModeProgress: mocks.getLegacyKanaModeProgress,
  upsertLegacyKanaModeProgress: mocks.upsertLegacyKanaModeProgress,
  getLegacyMistakeRecord: mocks.getLegacyMistakeRecord,
  upsertLegacyMistakeRecord: mocks.upsertLegacyMistakeRecord,
  getLegacyPronunciationProgress: mocks.getLegacyPronunciationProgress,
  upsertLegacyPronunciationProgress: mocks.upsertLegacyPronunciationProgress,
}));

function request(body: unknown, idempotencyKey?: string): Request {
  const headers = new Headers({ "content-type": "application/json" });

  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }

  return new Request("http://localhost/api/practice", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function importRoute(path: string): Promise<{ POST(request: Request): Promise<Response> }> {
  return import(path);
}

function defaultSubmitAnswerMock() {
  mocks.submitAnswer.mockImplementation(async (_input, options) => {
    await options?.afterPersist?.(fakeConnection, submitResult);

    return submitResult;
  });
}

describe("kana API compatibility", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-07T12:00:00.000Z"));

    for (const mock of Object.values(mocks)) {
      mock.mockReset();
    }

    defaultSubmitAnswerMock();
  });

  it("keeps kana response shape and dual-writes legacy progress through submitAnswer afterPersist", async () => {
    const route = await importRoute("@/app/api/practice/kana/route");

    const response = await route.POST(
      request({ itemId: "kana-a", isCorrect: true, submittedAnswer: "a" }, "kana-key-1"),
    );
    const json = await response.json();
    const input = mocks.submitAnswer.mock.calls[0][0] as SubmitAnswerInput;

    expect(response.status).toBe(200);
    expect(Object.keys(json)).toEqual(["record"]);
    expect(json.record).toMatchObject({
      userId: "local-user",
      itemType: "kana",
      itemId: "kana-a",
      status: "learning",
      correctCount: 1,
      wrongCount: 0,
      lastReviewedAt: "2026-06-07",
    });
    expect(input).toMatchObject({
      idempotencyKey: "kana-key-1",
      userId: "local-user",
      knowledgeItemId: "kana-a",
      questionTemplateId: null,
      questionType: "typed_recall",
      phase: "free_practice",
      evaluation: {
        source: "legacy_client",
        isCorrect: true,
        submittedAnswer: "a",
      },
      responseTimeMs: 0,
      usedHint: false,
      uncertain: false,
      questionDifficulty: 1,
      occurredAt: "2026-06-07T12:00:00.000Z",
    });
    expect(mocks.submitAnswer.mock.calls[0][1]).toHaveProperty("afterPersist");
    expect(mocks.getLegacyProgressRecord).toHaveBeenCalledWith(
      fakeConnection,
      "local-user",
      "kana",
      "kana-a",
    );
    expect(mocks.upsertLegacyProgressRecord.mock.calls[0][0]).toBe(fakeConnection);
  });

  it("creates a fallback idempotency key when old kana clients omit the header", async () => {
    const route = await importRoute("@/app/api/practice/kana/route");

    await route.POST(request({ itemId: "kana-a", isCorrect: false }));
    const input = mocks.submitAnswer.mock.calls[0][0] as SubmitAnswerInput;

    expect(input.idempotencyKey).toEqual(expect.any(String));
    expect(input.idempotencyKey.length).toBeGreaterThan(0);
  });

  it.each([
    ["recognition", "typed_recall"],
    ["listening", "audio_choice"],
    ["kana_pair", "kana_pair"],
  ] as const)("maps kana-mode %s to questionType %s", async (mode, questionType) => {
    const route = await importRoute("@/app/api/practice/kana-mode/route");

    const response = await route.POST(
      request({
        itemId: "kana-a",
        mode,
        direction: mode === "listening" ? "audio_to_hiragana" : "hiragana_to_romaji",
        isCorrect: false,
      }, `mode-key-${mode}`),
    );
    const json = await response.json();
    const input = mocks.submitAnswer.mock.calls[0][0] as SubmitAnswerInput;

    expect(response.status).toBe(200);
    expect(Object.keys(json)).toEqual(["progress", "mistake"]);
    expect(input).toMatchObject({
      idempotencyKey: `mode-key-${mode}`,
      userId: "local-user",
      knowledgeItemId: "kana-a",
      questionType,
      phase: "free_practice",
      evaluation: {
        source: "legacy_client",
        isCorrect: false,
      },
    });
    expect(mocks.getLegacyKanaModeProgress).toHaveBeenCalledWith(
      fakeConnection,
      "local-user",
      "kana-a",
      mode,
    );
    expect(mocks.getLegacyMistakeRecord.mock.calls[0][0]).toBe(fakeConnection);
    expect(mocks.upsertLegacyKanaModeProgress.mock.calls[0][0]).toBe(fakeConnection);
    expect(mocks.upsertLegacyMistakeRecord.mock.calls[0][0]).toBe(fakeConnection);
  });

  it("keeps kana-mode allKana validation before opening the submitAnswer transaction", async () => {
    const route = await importRoute("@/app/api/practice/kana-mode/route");

    const response = await route.POST(
      request({
        itemId: "missing-kana",
        mode: "recognition",
        direction: "hiragana_to_romaji",
        isCorrect: true,
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });

  it.each([
    ["steady", true],
    ["needs_practice", false],
  ] as const)("maps pronunciation rating %s to legacy_client isCorrect %s", async (rating, isCorrect) => {
    const route = await importRoute("@/app/api/practice/pronunciation/route");

    const response = await route.POST(request({ itemId: "kana-a", rating }, `pron-key-${rating}`));
    const json = await response.json();
    const input = mocks.submitAnswer.mock.calls[0][0] as SubmitAnswerInput;

    expect(response.status).toBe(200);
    expect(Object.keys(json)).toEqual(["record"]);
    expect(input).toMatchObject({
      idempotencyKey: `pron-key-${rating}`,
      userId: "local-user",
      knowledgeItemId: "kana-a",
      questionTemplateId: null,
      questionType: "speaking_self_rating",
      phase: "free_practice",
      evaluation: {
        source: "legacy_client",
        isCorrect,
        submittedAnswer: rating,
      },
    });
    expect(mocks.getLegacyPronunciationProgress).toHaveBeenCalledWith(
      fakeConnection,
      "local-user",
      "kana-a",
    );
    expect(mocks.upsertLegacyPronunciationProgress.mock.calls[0][0]).toBe(fakeConnection);
  });

  it("keeps pronunciation allKana validation before opening the submitAnswer transaction", async () => {
    const route = await importRoute("@/app/api/practice/pronunciation/route");

    const response = await route.POST(request({ itemId: "missing-kana", rating: "steady" }));

    expect(response.status).toBe(400);
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });

  it("propagates afterPersist failures so submitAnswer can roll back learning-core and legacy writes", async () => {
    const route = await importRoute("@/app/api/practice/kana-mode/route");
    mocks.upsertLegacyMistakeRecord.mockRejectedValueOnce(new Error("legacy mistake write failed"));

    await expect(
      route.POST(
        request({
          itemId: "kana-a",
          mode: "recognition",
          direction: "hiragana_to_romaji",
          isCorrect: false,
        }),
      ),
    ).rejects.toThrow("legacy mistake write failed");

    expect(mocks.submitAnswer).toHaveBeenCalledTimes(1);
    expect(mocks.upsertLegacyMistakeRecord.mock.calls[0][0]).toBe(fakeConnection);
  });

  it("uses mocked existing legacy rows when computing route-compatible records", async () => {
    const route = await importRoute("@/app/api/practice/kana-mode/route");
    const progress: KanaModeProgressRecord = {
      id: "local-user-kana-a-recognition",
      userId: "local-user",
      itemId: "kana-a",
      mode: "recognition",
      status: "learning",
      srsLevel: 1,
      correctCount: 1,
      wrongCount: 0,
      streak: 1,
      lastPracticedAt: "2026-06-06",
      nextReviewAt: "2026-06-07",
    };
    const mistake: MistakeRecord = {
      id: "local-user-kana-a-recognition-hiragana_to_romaji",
      userId: "local-user",
      itemId: "kana-a",
      mode: "recognition",
      direction: "hiragana_to_romaji",
      wrongCount: 2,
      lastWrongAt: "2026-06-06",
      lastCorrectAt: null,
      active: 1,
    };
    mocks.getLegacyKanaModeProgress.mockResolvedValueOnce(progress);
    mocks.getLegacyMistakeRecord.mockResolvedValueOnce(mistake);

    const response = await route.POST(
      request({
        itemId: "kana-a",
        mode: "recognition",
        direction: "hiragana_to_romaji",
        isCorrect: true,
      }),
    );
    const json = await response.json();

    expect(json.progress).toMatchObject({
      correctCount: 2,
      streak: 2,
      status: "familiar",
      lastPracticedAt: "2026-06-07",
    });
    expect(json.mistake).toMatchObject({
      wrongCount: 2,
      lastCorrectAt: "2026-06-07",
      active: 0,
    });
  });

  it("computes pronunciation response records from existing legacy rows", async () => {
    const route = await importRoute("@/app/api/practice/pronunciation/route");
    const row: PronunciationProgressRecord = {
      id: "local-user-kana-a-pronunciation",
      userId: "local-user",
      itemId: "kana-a",
      status: "needs_practice",
      practiceCount: 2,
      lastPracticedAt: "2026-06-06",
      lastSelfRating: "needs_practice",
    };
    mocks.getLegacyPronunciationProgress.mockResolvedValueOnce(row);

    const response = await route.POST(request({ itemId: "kana-a", rating: "steady" }));
    const json = await response.json();

    expect(json.record).toMatchObject({
      id: "local-user-kana-a-pronunciation",
      status: "steady",
      practiceCount: 3,
      lastPracticedAt: "2026-06-07",
      lastSelfRating: "steady",
    });
  });

  it("computes kana response records from existing legacy rows", async () => {
    const route = await importRoute("@/app/api/practice/kana/route");
    const row: ProgressRecord = {
      userId: "local-user",
      itemType: "kana",
      itemId: "kana-a",
      status: "learning",
      correctCount: 1,
      wrongCount: 1,
      lastReviewedAt: "2026-06-06",
      nextReviewAt: "2026-06-07",
    };
    mocks.getLegacyProgressRecord.mockResolvedValueOnce(row);

    const response = await route.POST(request({ itemId: "kana-a", isCorrect: false }));
    const json = await response.json();

    expect(json.record).toMatchObject({
      correctCount: 1,
      wrongCount: 2,
      status: "learning",
      lastReviewedAt: "2026-06-07",
      nextReviewAt: "2026-06-08",
    });
  });
});
