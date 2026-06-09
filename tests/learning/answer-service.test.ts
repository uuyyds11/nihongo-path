import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AnswerEvidence,
  MasteryStateRecord,
  QuestionType,
  ReviewRating,
  StoredMemoryState,
} from "@/lib/learning/core-types";
import type {
  AnswerEventRecord,
  StableAnswerResultSnapshot,
} from "@/lib/db/repositories/learning-repository";
import type { SubmitAnswerInput } from "@/lib/learning/answer-service";
import { createAnswerServiceForTests } from "@/lib/learning/answer-service";

type FakeStore = {
  events: AnswerEventRecord[];
  memory: Map<string, StoredMemoryState>;
  mastery: Map<string, MasteryStateRecord>;
};

type FakeConnection = {
  name: string;
  store: FakeStore;
};

type FailurePoint = "insertAnswerEvent" | "upsertMemoryState" | "upsertMasteryState";

const occurredAt = "2026-06-07T01:00:00.000Z";

const baseInput = (
  overrides: Partial<SubmitAnswerInput> = {},
): SubmitAnswerInput => ({
  idempotencyKey: "key-1",
  userId: "user-1",
  knowledgeItemId: "kana-a",
  questionTemplateId: "qt-1",
  questionType: "typed_recall",
  phase: "review",
  evaluation: {
    source: "server",
    submittedAnswer: " A ",
    acceptedAnswers: ["a"],
  },
  responseTimeMs: 5000,
  usedHint: false,
  uncertain: false,
  questionDifficulty: 1,
  occurredAt,
  ...overrides,
});

const memoryKey = (userId: string, knowledgeItemId: string) => `${userId}:${knowledgeItemId}`;

const cloneStore = (store: FakeStore): FakeStore => ({
  events: structuredClone(store.events),
  memory: new Map(Array.from(store.memory.entries()).map(([key, value]) => [key, structuredClone(value)])),
  mastery: new Map(
    Array.from(store.mastery.entries()).map(([key, value]) => [key, structuredClone(value)]),
  ),
});

const replaceStore = (target: FakeStore, source: FakeStore): void => {
  target.events = source.events;
  target.memory = source.memory;
  target.mastery = source.mastery;
};

const createStore = (): FakeStore => ({
  events: [],
  memory: new Map(),
  mastery: new Map(),
});

const createInitialMemoryState = (
  userId: string,
  knowledgeItemId: string,
  now: Date,
): StoredMemoryState => ({
  userId,
  knowledgeItemId,
  dueAt: now.toISOString(),
  stability: 0,
  difficulty: 0,
  elapsedDays: 0,
  scheduledDays: 0,
  reps: 0,
  lapses: 0,
  learningState: "new",
  lastReviewAt: null,
  lastRating: null,
});

const createMasteryState = (
  overrides: Partial<MasteryStateRecord> = {},
): MasteryStateRecord => ({
  userId: "user-1",
  knowledgeItemId: "kana-a",
  level: "learning",
  score: 0.6,
  totalAttempts: 1,
  correctAttempts: 1,
  distinctQuestionTypes: 1,
  delayedCorrectReviews: 1,
  currentRetention: 0.75,
  lastAttemptAt: occurredAt,
  ...overrides,
});

const createStoredDuplicateEvent = (): AnswerEventRecord => {
  const memory = scheduleReview(
    createInitialMemoryState("user-1", "kana-a", new Date(occurredAt)),
    "good",
    new Date(occurredAt),
  );
  const mastery = createMasteryState();
  const result: StableAnswerResultSnapshot = {
    eventId: "answer-already-written",
    isCorrect: true,
    rating: "good",
    memory,
    mastery,
  };

  return {
    id: result.eventId,
    idempotencyKey: "key-1",
    userId: "user-1",
    knowledgeItemId: "kana-a",
    questionTemplateId: "qt-1",
    questionType: "typed_recall",
    phase: "review",
    evaluationSource: "server",
    isCorrect: true,
    responseTimeMs: 5000,
    usedHint: false,
    uncertain: false,
    rating: "good",
    answer: {
      source: "server",
      submittedAnswer: " A ",
      normalizedAnswer: "a",
      acceptedAnswers: ["a"],
    },
    result,
    occurredAt,
  };
};

const createIdempotencyDuplicateError = (): Error & {
  errno: number;
  code: string;
  sqlMessage: string;
} =>
  Object.assign(new Error("Duplicate entry 'key-1' for key 'answer_events.idempotencyKey'"), {
    errno: 1062,
    code: "ER_DUP_ENTRY",
    sqlMessage: "Duplicate entry 'key-1' for key 'answer_events.idempotencyKey'",
  });

const scheduleReview = (
  memory: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState => ({
  ...memory,
  dueAt: new Date(now.getTime() + 86_400_000).toISOString(),
  reps: memory.reps + 1,
  scheduledDays: 1,
  learningState: rating === "again" ? "learning" : "review",
  lastReviewAt: now.toISOString(),
  lastRating: rating,
});

const estimateRetention = vi.fn(() => 0.75);

const applyAnswerToMastery = (
  previous: MasteryStateRecord,
  event: {
    questionType: QuestionType;
    phase: AnswerEvidence["phase"];
    isCorrect: boolean;
    occurredAt: string;
  },
  currentRetention: number,
): MasteryStateRecord => ({
  ...previous,
  level: "learning",
  score: event.isCorrect ? 0.6 : 0.15,
  totalAttempts: previous.totalAttempts + 1,
  correctAttempts: previous.correctAttempts + (event.isCorrect ? 1 : 0),
  distinctQuestionTypes: event.isCorrect ? Math.min(2, previous.distinctQuestionTypes + 1) : previous.distinctQuestionTypes,
  delayedCorrectReviews:
    previous.delayedCorrectReviews + (event.isCorrect && event.phase === "review" ? 1 : 0),
  currentRetention,
  lastAttemptAt: event.occurredAt,
});

function createHarness(options: {
  failAt?: FailurePoint;
  raceDuplicateEvent?: AnswerEventRecord;
  scheduleReviewImpl?: typeof scheduleReview;
  applyMasteryImpl?: typeof applyAnswerToMastery;
} = {}) {
  const committedStore = createStore();
  const calls: string[] = [];
  const repoCalls: string[] = [];
  let transactionNumber = 0;
  let idNumber = 0;

  const failIf = (point: FailurePoint): void => {
    if (options.failAt === point) {
      throw new Error(`${point} failed`);
    }
  };

  const service = createAnswerServiceForTests({
    createId: () => {
      idNumber += 1;
      return `answer-${idNumber}`;
    },
    transaction: async (work) => {
      transactionNumber += 1;
      const connection: FakeConnection = {
        name: `tx-${transactionNumber}`,
        store: cloneStore(committedStore),
      };

      try {
        const result = await work(connection as never);
        replaceStore(committedStore, connection.store);
        calls.push("commit");
        return result;
      } catch (error) {
        calls.push("rollback");
        throw error;
      }
    },
    repository: {
      getAnswerEventByIdempotencyKey: async (connection, key) => {
        repoCalls.push("getAnswerEventByIdempotencyKey");

        return (connection as unknown as FakeConnection).store.events.find(
          (event) => event.idempotencyKey === key,
        );
      },
      getAnswerEventByIdempotencyKeyForUpdate: async (connection, key) => {
        repoCalls.push("getAnswerEventByIdempotencyKeyForUpdate");

        if (options.raceDuplicateEvent) {
          return options.raceDuplicateEvent;
        }

        return (connection as unknown as FakeConnection).store.events.find(
          (event) => event.idempotencyKey === key,
        );
      },
      insertAnswerEvent: async (connection, event) => {
        repoCalls.push("insertAnswerEvent");
        if (options.raceDuplicateEvent) {
          throw createIdempotencyDuplicateError();
        }
        failIf("insertAnswerEvent");
        (connection as unknown as FakeConnection).store.events.push(structuredClone(event));
      },
      getMemoryState: async (connection, userId, knowledgeItemId) => {
        repoCalls.push("getMemoryState");
        return (connection as unknown as FakeConnection).store.memory.get(
          memoryKey(userId, knowledgeItemId),
        );
      },
      upsertMemoryState: async (connection, memory) => {
        repoCalls.push("upsertMemoryState");
        failIf("upsertMemoryState");
        (connection as unknown as FakeConnection).store.memory.set(
          memoryKey(memory.userId, memory.knowledgeItemId),
          structuredClone(memory),
        );
      },
      getMasteryState: async (connection, userId, knowledgeItemId) => {
        repoCalls.push("getMasteryState");
        return (connection as unknown as FakeConnection).store.mastery.get(
          memoryKey(userId, knowledgeItemId),
        );
      },
      upsertMasteryState: async (connection, mastery) => {
        repoCalls.push("upsertMasteryState");
        failIf("upsertMasteryState");
        (connection as unknown as FakeConnection).store.mastery.set(
          memoryKey(mastery.userId, mastery.knowledgeItemId),
          structuredClone(mastery),
        );
      },
    },
    scheduler: {
      createInitialMemoryState,
      scheduleReview: options.scheduleReviewImpl ?? scheduleReview,
      estimateRetention,
    },
    mastery: {
      applyAnswerToMastery: options.applyMasteryImpl ?? applyAnswerToMastery,
    },
  });

  return { service, store: committedStore, calls, repoCalls };
}

describe("answer service", () => {
  beforeEach(() => {
    estimateRetention.mockClear();
  });

  it("writes exactly one event and updates memory and mastery for a first submission", async () => {
    const { service, store } = createHarness();

    const result = await service.submitAnswer(baseInput());

    expect(result).toMatchObject({
      duplicate: false,
      eventId: "answer-1",
      isCorrect: true,
      rating: "good",
    });
    expect(store.events).toHaveLength(1);
    expect(store.events[0]).toMatchObject({
      id: "answer-1",
      idempotencyKey: "key-1",
      evaluationSource: "server",
      isCorrect: true,
      rating: "good",
      answer: {
        source: "server",
        submittedAnswer: " A ",
        normalizedAnswer: "a",
        acceptedAnswers: ["a"],
      },
    });
    expect(store.memory.get("user-1:kana-a")).toEqual(result.memory);
    expect(store.mastery.get("user-1:kana-a")).toEqual(result.mastery);
  });

  it("returns the stored snapshot for a duplicate idempotency key and writes nothing", async () => {
    const { service, store } = createHarness();
    const first = await service.submitAnswer(baseInput());
    const snapshot = structuredClone(store.events[0].result);
    store.memory.set("user-1:kana-a", { ...first.memory, reps: 999 });

    const duplicate = await service.submitAnswer(
      baseInput({
        evaluation: {
          source: "server",
          submittedAnswer: "wrong",
          acceptedAnswers: ["nope"],
        },
      }),
    );

    expect(duplicate).toEqual({ ...snapshot, duplicate: true });
    expect(store.events).toHaveLength(1);
    expect(store.memory.get("user-1:kana-a")?.reps).toBe(999);
  });

  it("rates an uncertain correct answer as again", async () => {
    const { service } = createHarness();

    const result = await service.submitAnswer(baseInput({ uncertain: true }));

    expect(result.isCorrect).toBe(true);
    expect(result.rating).toBe("again");
    expect(result.memory.lastRating).toBe("again");
  });

  it("records legacy_client source and uses supplied correctness without server matching", async () => {
    const { service, store } = createHarness();

    const result = await service.submitAnswer(
      baseInput({
        evaluation: {
          source: "legacy_client",
          isCorrect: false,
          submittedAnswer: "a",
        },
      }),
    );

    expect(result.isCorrect).toBe(false);
    expect(result.rating).toBe("again");
    expect(store.events[0]).toMatchObject({
      evaluationSource: "legacy_client",
      isCorrect: false,
      answer: {
        source: "legacy_client",
        submittedAnswer: "a",
      },
    });
    expect(store.events[0].answer).not.toHaveProperty("normalizedAnswer");
  });

  it("persists the answer with a conservative memory fallback when scheduling fails", async () => {
    const { service, store } = createHarness({
      scheduleReviewImpl: () => {
        throw new Error("scheduler exploded");
      },
    });

    const result = await service.submitAnswer(baseInput());

    expect(result.duplicate).toBe(false);
    expect(result.memory).toMatchObject({
      dueAt: "2026-06-08T01:00:00.000Z",
      reps: 1,
      scheduledDays: 1,
      learningState: "learning",
      lastReviewAt: occurredAt,
      lastRating: "good",
    });
    expect(store.events).toHaveLength(1);
    expect(store.memory.get("user-1:kana-a")).toEqual(result.memory);
  });

  it("persists the answer with conservative mastery when mastery derivation fails", async () => {
    const { service, store } = createHarness({
      applyMasteryImpl: () => {
        throw new Error("mastery exploded");
      },
    });

    const result = await service.submitAnswer(baseInput());

    expect(result.mastery).toMatchObject({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      level: "learning",
      totalAttempts: 1,
      correctAttempts: 1,
      currentRetention: 0.75,
      lastAttemptAt: occurredAt,
    });
    expect(store.events).toHaveLength(1);
    expect(store.mastery.get("user-1:kana-a")).toEqual(result.mastery);
  });

  it("rolls back derived writes when a repository write fails", async () => {
    const { service, store, calls } = createHarness({ failAt: "upsertMasteryState" });

    await expect(service.submitAnswer(baseInput())).rejects.toThrow("upsertMasteryState failed");

    expect(calls).toEqual(["rollback"]);
    expect(store.events).toHaveLength(0);
    expect(store.memory.size).toBe(0);
    expect(store.mastery.size).toBe(0);
  });

  it("runs afterPersist only for new events, on the same connection, and rolls back on hook failure", async () => {
    const { service, store, calls } = createHarness();
    const seenConnections: string[] = [];

    await expect(
      service.submitAnswer(baseInput(), {
        afterPersist: async (connection, result) => {
          seenConnections.push((connection as unknown as FakeConnection).name);
          expect(result.eventId).toBe("answer-1");
          throw new Error("hook failed");
        },
      }),
    ).rejects.toThrow("hook failed");

    expect(seenConnections).toEqual(["tx-1"]);
    expect(calls).toEqual(["rollback"]);
    expect(store.events).toHaveLength(0);

    const first = await service.submitAnswer(baseInput());
    const afterPersist = vi.fn();
    const duplicate = await service.submitAnswer(baseInput(), { afterPersist });

    expect(first.duplicate).toBe(false);
    expect(duplicate.duplicate).toBe(true);
    expect(afterPersist).not.toHaveBeenCalled();
  });

  it("omits duplicate from resultJson and adds duplicate true on retry", async () => {
    const { service, store } = createHarness();

    const first = await service.submitAnswer(baseInput());
    const storedSnapshot = store.events[0].result as StableAnswerResultSnapshot & {
      duplicate?: boolean;
    };
    const duplicate = await service.submitAnswer(baseInput());

    expect(storedSnapshot).toEqual({
      eventId: first.eventId,
      isCorrect: first.isCorrect,
      rating: first.rating,
      memory: first.memory,
      mastery: first.mastery,
    });
    expect(storedSnapshot.duplicate).toBeUndefined();
    expect(duplicate).toEqual({ ...storedSnapshot, duplicate: true });
  });

  it("returns the stored duplicate snapshot when insert races an idempotency unique conflict", async () => {
    const raceDuplicateEvent = createStoredDuplicateEvent();
    const { service, store, repoCalls } = createHarness({ raceDuplicateEvent });
    const afterPersist = vi.fn();

    const result = await service.submitAnswer(baseInput(), { afterPersist });

    expect(result).toEqual({ ...raceDuplicateEvent.result, duplicate: true });
    expect(afterPersist).not.toHaveBeenCalled();
    expect(store.events).toHaveLength(0);
    expect(store.memory.size).toBe(0);
    expect(store.mastery.size).toBe(0);
    expect(repoCalls).toEqual([
      "getAnswerEventByIdempotencyKey",
      "getMemoryState",
      "getMasteryState",
      "insertAnswerEvent",
      "getAnswerEventByIdempotencyKeyForUpdate",
    ]);
  });
});
