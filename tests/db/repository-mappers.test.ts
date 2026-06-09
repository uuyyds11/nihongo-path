import type { PoolConnection } from "mysql2/promise";
import { describe, expect, it } from "vitest";
import {
  getKnowledgeItem,
  getQuestionTemplate,
  listQuestionTemplatesForItem,
  mapKnowledgeItemRow,
  mapQuestionTemplateRow,
} from "@/lib/db/repositories/content-repository";
import {
  getAnswerEventByIdempotencyKey,
  getAnswerEventByIdempotencyKeyForUpdate,
  getMasteryState,
  getMemoryState,
  insertAnswerEvent,
  listAnswerEventsForItem,
  mapAnswerEventRow,
  mapMasteryStateRow,
  mapStoredMemoryStateRow,
  upsertMasteryState,
  upsertMemoryState,
  type AnswerEventRecord,
} from "@/lib/db/repositories/learning-repository";
import {
  upsertLegacyKanaModeProgress,
  upsertLegacyMistakeRecord,
  upsertLegacyProgressRecord,
  upsertLegacyPronunciationProgress,
} from "@/lib/db/repositories/legacy-kana";

type ExecuteCall = {
  sql: string;
  params: unknown[];
};

function createFakeConnection(rows: unknown[] = []) {
  const calls: ExecuteCall[] = [];
  const connection = {
    execute: async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params: [...params] });
      return [rows, []];
    },
  } as unknown as PoolConnection;

  return { connection, calls };
}

function isoDate(value: string) {
  return new Date(value);
}

function expectOnDuplicate(call: ExecuteCall) {
  expect(call.sql).toMatch(/ON\s+DUPLICATE\s+KEY\s+UPDATE/i);
}

function normalizeSql(sql: string) {
  return sql.replace(/\s+/g, " ").trim();
}

function expectSqlContains(call: ExecuteCall, fragment: string) {
  expect(normalizeSql(call.sql)).toContain(fragment);
}

function representativeResultSnapshot() {
  return {
    eventId: "event-1",
    isCorrect: true,
    rating: "good",
    memory: {
      userId: "user-1",
      knowledgeItemId: "kana-a",
      dueAt: "2026-06-06T00:00:00.000Z",
      stability: 1,
      difficulty: 2,
      elapsedDays: 0,
      scheduledDays: 1,
      reps: 1,
      lapses: 0,
      learningState: "review",
      lastReviewAt: "2026-06-05T00:00:00.000Z",
      lastRating: "good",
    },
    mastery: {
      userId: "user-1",
      knowledgeItemId: "kana-a",
      level: "learning",
      score: 0.25,
      totalAttempts: 1,
      correctAttempts: 1,
      distinctQuestionTypes: 1,
      delayedCorrectReviews: 0,
      currentRetention: 0.9,
      lastAttemptAt: "2026-06-05T00:00:00.000Z",
    },
  } as const;
}

function representativeAnswerEventRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "event-1",
    idempotencyKey: "key-1",
    userId: "user-1",
    knowledgeItemId: "kana-a",
    questionTemplateId: "template-1",
    questionType: "typed_recall",
    phase: "review",
    evaluationSource: "server",
    isCorrect: 1,
    responseTimeMs: 1200,
    usedHint: false,
    uncertain: 0,
    rating: "good",
    answerJson: "{\"value\":\"a\"}",
    resultJson: representativeResultSnapshot(),
    occurredAt: "2026-06-05 12:00:00.000",
    ...overrides,
  };
}

describe("repository mappers", () => {
  it("maps knowledge item JSON strings, JSON objects, and active values", () => {
    expect(
      mapKnowledgeItemRow({
        id: "kana-a",
        topicId: "topic-kana",
        kind: "kana",
        slug: "a",
        title: "A",
        contentJson: "{\"hiragana\":\"あ\"}",
        difficulty: "1.25",
        primarySkill: "vocabulary",
        active: 1,
      })
    ).toEqual({
      id: "kana-a",
      topicId: "topic-kana",
      kind: "kana",
      slug: "a",
      title: "A",
      content: { hiragana: "あ" },
      difficulty: 1.25,
      primarySkill: "vocabulary",
      active: true,
    });

    expect(
      mapKnowledgeItemRow({
        id: "kana-i",
        topicId: "topic-kana",
        kind: "kana",
        slug: "i",
        title: "I",
        contentJson: { hiragana: "い" },
        difficulty: 2,
        primarySkill: "vocabulary",
        active: false,
      }).active
    ).toBe(false);
  });

  it("maps question template JSON strings, JSON objects, and null explanation ids", () => {
    expect(
      mapQuestionTemplateRow({
        id: "kana-a-typed",
        primaryKnowledgeItemId: "kana-a",
        questionType: "typed_recall",
        promptJson: "{\"text\":\"あ\"}",
        answerJson: { romaji: "a" },
        explanationId: null,
        difficulty: "1.50",
        active: true,
      })
    ).toEqual({
      id: "kana-a-typed",
      primaryKnowledgeItemId: "kana-a",
      questionType: "typed_recall",
      prompt: { text: "あ" },
      answer: { romaji: "a" },
      explanationId: null,
      difficulty: 1.5,
      active: true,
    });
  });

  it("maps stored memory state dates and nullable ratings", () => {
    expect(
      mapStoredMemoryStateRow({
        userId: "user-1",
        knowledgeItemId: "kana-a",
        dueAt: isoDate("2026-06-05T10:20:30.000Z"),
        stability: "3.5",
        difficulty: 2,
        elapsedDays: 1,
        scheduledDays: 2,
        reps: 3,
        lapses: 0,
        learningState: "review",
        lastReviewAt: "2026-06-04 09:15:00.000",
        lastRating: null,
      })
    ).toEqual({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      dueAt: "2026-06-05T10:20:30.000Z",
      stability: 3.5,
      difficulty: 2,
      elapsedDays: 1,
      scheduledDays: 2,
      reps: 3,
      lapses: 0,
      learningState: "review",
      lastReviewAt: "2026-06-04T09:15:00.000Z",
      lastRating: null,
    });
  });

  it("maps mastery state dates and DECIMAL strings or numbers", () => {
    expect(
      mapMasteryStateRow({
        userId: "user-1",
        knowledgeItemId: "kana-a",
        level: "familiar",
        score: "0.875",
        totalAttempts: 8,
        correctAttempts: 7,
        distinctQuestionTypes: 3,
        delayedCorrectReviews: 2,
        currentRetention: 0.92,
        lastAttemptAt: null,
      })
    ).toEqual({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      level: "familiar",
      score: 0.875,
      totalAttempts: 8,
      correctAttempts: 7,
      distinctQuestionTypes: 3,
      delayedCorrectReviews: 2,
      currentRetention: 0.92,
      lastAttemptAt: null,
    });
  });

  it("maps answer event JSON strings, JSON objects, booleans, and result snapshots", () => {
    const result = {
      eventId: "event-1",
      isCorrect: true,
      rating: "good",
      memory: {
        userId: "user-1",
        knowledgeItemId: "kana-a",
        dueAt: "2026-06-06T00:00:00.000Z",
        stability: 1,
        difficulty: 2,
        elapsedDays: 0,
        scheduledDays: 1,
        reps: 1,
        lapses: 0,
        learningState: "review",
        lastReviewAt: "2026-06-05T00:00:00.000Z",
        lastRating: "good",
      },
      mastery: {
        userId: "user-1",
        knowledgeItemId: "kana-a",
        level: "learning",
        score: 0.25,
        totalAttempts: 1,
        correctAttempts: 1,
        distinctQuestionTypes: 1,
        delayedCorrectReviews: 0,
        currentRetention: 0.9,
        lastAttemptAt: "2026-06-05T00:00:00.000Z",
      },
    };

    expect(
      mapAnswerEventRow({
        id: "event-1",
        idempotencyKey: "key-1",
        userId: "user-1",
        knowledgeItemId: "kana-a",
        questionTemplateId: "template-1",
        questionType: "typed_recall",
        phase: "review",
        evaluationSource: "server",
        isCorrect: 1,
        responseTimeMs: 1200,
        usedHint: false,
        uncertain: 0,
        rating: "good",
        answerJson: "{\"value\":\"a\"}",
        resultJson: result,
        occurredAt: "2026-06-05 12:00:00.000",
      })
    ).toEqual({
      id: "event-1",
      idempotencyKey: "key-1",
      userId: "user-1",
      knowledgeItemId: "kana-a",
      questionTemplateId: "template-1",
      questionType: "typed_recall",
      phase: "review",
      evaluationSource: "server",
      isCorrect: true,
      responseTimeMs: 1200,
      usedHint: false,
      uncertain: false,
      rating: "good",
      answer: { value: "a" },
      result,
      occurredAt: "2026-06-05T12:00:00.000Z",
    });
  });
});

describe("repository SQL boundaries", () => {
  it("reads a knowledge item with parameterized content SQL and maps the row", async () => {
    const { connection, calls } = createFakeConnection([
      {
        id: "kana-ka",
        topicId: "topic-kana",
        kind: "kana",
        slug: "ka",
        title: "Ka",
        contentJson: "{\"romaji\":\"ka\"}",
        difficulty: "1.75",
        primarySkill: "vocabulary",
        active: 1,
      },
    ]);

    const record = await getKnowledgeItem(connection, "kana-ka");

    expect(calls).toHaveLength(1);
    expectSqlContains(calls[0], "FROM knowledge_items WHERE id = ? LIMIT 1");
    expect(calls[0].params).toEqual(["kana-ka"]);
    expect(record).toEqual({
      id: "kana-ka",
      topicId: "topic-kana",
      kind: "kana",
      slug: "ka",
      title: "Ka",
      content: { romaji: "ka" },
      difficulty: 1.75,
      primarySkill: "vocabulary",
      active: true,
    });
  });

  it("reads a question template with parameterized content SQL and maps the row", async () => {
    const { connection, calls } = createFakeConnection([
      {
        id: "kana-ka-typed",
        primaryKnowledgeItemId: "kana-ka",
        questionType: "typed_recall",
        promptJson: { text: "ka" },
        answerJson: "{\"romaji\":\"ka\"}",
        explanationId: null,
        difficulty: "1.25",
        active: false,
      },
    ]);

    const record = await getQuestionTemplate(connection, "kana-ka-typed");

    expect(calls).toHaveLength(1);
    expectSqlContains(calls[0], "FROM question_templates WHERE id = ? LIMIT 1");
    expect(calls[0].params).toEqual(["kana-ka-typed"]);
    expect(record).toEqual({
      id: "kana-ka-typed",
      primaryKnowledgeItemId: "kana-ka",
      questionType: "typed_recall",
      prompt: { text: "ka" },
      answer: { romaji: "ka" },
      explanationId: null,
      difficulty: 1.25,
      active: false,
    });
  });

  it("lists question templates for an item with stable ordering and mapped rows", async () => {
    const { connection, calls } = createFakeConnection([
      {
        id: "kana-ka-choice",
        primaryKnowledgeItemId: "kana-ka",
        questionType: "multiple_choice",
        promptJson: "{\"text\":\"ka\"}",
        answerJson: { romaji: "ka" },
        explanationId: "explanation-ka",
        difficulty: 1,
        active: 1,
      },
      {
        id: "kana-ka-typed",
        primaryKnowledgeItemId: "kana-ka",
        questionType: "typed_recall",
        promptJson: { text: "ka" },
        answerJson: "{\"romaji\":\"ka\"}",
        explanationId: null,
        difficulty: "2.00",
        active: true,
      },
    ]);

    const records = await listQuestionTemplatesForItem(connection, "kana-ka");

    expect(calls).toHaveLength(1);
    expectSqlContains(
      calls[0],
      "FROM question_templates WHERE primaryKnowledgeItemId = ? ORDER BY difficulty ASC, id ASC"
    );
    expect(calls[0].params).toEqual(["kana-ka"]);
    expect(records).toEqual([
      {
        id: "kana-ka-choice",
        primaryKnowledgeItemId: "kana-ka",
        questionType: "multiple_choice",
        prompt: { text: "ka" },
        answer: { romaji: "ka" },
        explanationId: "explanation-ka",
        difficulty: 1,
        active: true,
      },
      {
        id: "kana-ka-typed",
        primaryKnowledgeItemId: "kana-ka",
        questionType: "typed_recall",
        prompt: { text: "ka" },
        answer: { romaji: "ka" },
        explanationId: null,
        difficulty: 2,
        active: true,
      },
    ]);
  });

  it("reads an answer event by idempotency key with parameterized learning SQL", async () => {
    const { connection, calls } = createFakeConnection([representativeAnswerEventRow()]);

    const record = await getAnswerEventByIdempotencyKey(connection, "key-1");

    expect(calls).toHaveLength(1);
    expectSqlContains(calls[0], "FROM answer_events WHERE idempotencyKey = ? LIMIT 1");
    expect(calls[0].params).toEqual(["key-1"]);
    expect(record).toEqual({
      id: "event-1",
      idempotencyKey: "key-1",
      userId: "user-1",
      knowledgeItemId: "kana-a",
      questionTemplateId: "template-1",
      questionType: "typed_recall",
      phase: "review",
      evaluationSource: "server",
      isCorrect: true,
      responseTimeMs: 1200,
      usedHint: false,
      uncertain: false,
      rating: "good",
      answer: { value: "a" },
      result: representativeResultSnapshot(),
      occurredAt: "2026-06-05T12:00:00.000Z",
    });
  });

  it("uses a locking current read for answer event idempotency conflict recovery", async () => {
    const { connection, calls } = createFakeConnection([representativeAnswerEventRow()]);

    const record = await getAnswerEventByIdempotencyKeyForUpdate(connection, "key-1");

    expect(calls).toHaveLength(1);
    expectSqlContains(calls[0], "FROM answer_events WHERE idempotencyKey = ? LIMIT 1 FOR UPDATE");
    expect(calls[0].params).toEqual(["key-1"]);
    expect(record).toEqual({
      id: "event-1",
      idempotencyKey: "key-1",
      userId: "user-1",
      knowledgeItemId: "kana-a",
      questionTemplateId: "template-1",
      questionType: "typed_recall",
      phase: "review",
      evaluationSource: "server",
      isCorrect: true,
      responseTimeMs: 1200,
      usedHint: false,
      uncertain: false,
      rating: "good",
      answer: { value: "a" },
      result: representativeResultSnapshot(),
      occurredAt: "2026-06-05T12:00:00.000Z",
    });
  });

  it("reads memory state with parameterized learning SQL and maps dates", async () => {
    const { connection, calls } = createFakeConnection([
      {
        userId: "user-1",
        knowledgeItemId: "kana-a",
        dueAt: "2026-06-06 08:00:00.000",
        stability: "1.5",
        difficulty: 2,
        elapsedDays: 1,
        scheduledDays: 2,
        reps: 3,
        lapses: 0,
        learningState: "review",
        lastReviewAt: null,
        lastRating: "good",
      },
    ]);

    const record = await getMemoryState(connection, "user-1", "kana-a");

    expect(calls).toHaveLength(1);
    expectSqlContains(
      calls[0],
      "FROM memory_states WHERE userId = ? AND knowledgeItemId = ? LIMIT 1"
    );
    expect(calls[0].params).toEqual(["user-1", "kana-a"]);
    expect(record).toEqual({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      dueAt: "2026-06-06T08:00:00.000Z",
      stability: 1.5,
      difficulty: 2,
      elapsedDays: 1,
      scheduledDays: 2,
      reps: 3,
      lapses: 0,
      learningState: "review",
      lastReviewAt: null,
      lastRating: "good",
    });
  });

  it("reads mastery state with parameterized learning SQL and maps decimals", async () => {
    const { connection, calls } = createFakeConnection([
      {
        userId: "user-1",
        knowledgeItemId: "kana-a",
        level: "familiar",
        score: "0.500",
        totalAttempts: 4,
        correctAttempts: 3,
        distinctQuestionTypes: 2,
        delayedCorrectReviews: 1,
        currentRetention: "0.875",
        lastAttemptAt: isoDate("2026-06-05T09:00:00.000Z"),
      },
    ]);

    const record = await getMasteryState(connection, "user-1", "kana-a");

    expect(calls).toHaveLength(1);
    expectSqlContains(
      calls[0],
      "FROM mastery_states WHERE userId = ? AND knowledgeItemId = ? LIMIT 1"
    );
    expect(calls[0].params).toEqual(["user-1", "kana-a"]);
    expect(record).toEqual({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      level: "familiar",
      score: 0.5,
      totalAttempts: 4,
      correctAttempts: 3,
      distinctQuestionTypes: 2,
      delayedCorrectReviews: 1,
      currentRetention: 0.875,
      lastAttemptAt: "2026-06-05T09:00:00.000Z",
    });
  });

  it("lists answer events for an item with stable ordering and mapped rows", async () => {
    const secondResult = {
      ...representativeResultSnapshot(),
      eventId: "event-2",
      isCorrect: false,
      rating: "again",
    };
    const { connection, calls } = createFakeConnection([
      representativeAnswerEventRow(),
      representativeAnswerEventRow({
        id: "event-2",
        idempotencyKey: "key-2",
        isCorrect: 0,
        rating: "again",
        resultJson: JSON.stringify(secondResult),
        occurredAt: isoDate("2026-06-05T12:05:00.000Z"),
      }),
    ]);

    const records = await listAnswerEventsForItem(connection, "user-1", "kana-a");

    expect(calls).toHaveLength(1);
    expectSqlContains(
      calls[0],
      "FROM answer_events WHERE userId = ? AND knowledgeItemId = ? ORDER BY occurredAt ASC, id ASC"
    );
    expect(calls[0].params).toEqual(["user-1", "kana-a"]);
    expect(records).toHaveLength(2);
    expect(records[0]?.id).toBe("event-1");
    expect(records[0]?.isCorrect).toBe(true);
    expect(records[1]).toMatchObject({
      id: "event-2",
      idempotencyKey: "key-2",
      isCorrect: false,
      rating: "again",
      result: secondResult,
      occurredAt: "2026-06-05T12:05:00.000Z",
    });
  });

  it("upserts memory and mastery with duplicate-key updates, but appends answer events", async () => {
    const { connection, calls } = createFakeConnection();
    const event: AnswerEventRecord = {
      id: "event-1",
      idempotencyKey: "key-1",
      userId: "user-1",
      knowledgeItemId: "kana-a",
      questionTemplateId: null,
      questionType: "typed_recall",
      phase: "review",
      evaluationSource: "server",
      isCorrect: true,
      responseTimeMs: 900,
      usedHint: false,
      uncertain: false,
      rating: "good",
      answer: { value: "a" },
      result: {
        eventId: "event-1",
        isCorrect: true,
        rating: "good",
        memory: {
          userId: "user-1",
          knowledgeItemId: "kana-a",
          dueAt: "2026-06-06T00:00:00.000Z",
          stability: 1,
          difficulty: 2,
          elapsedDays: 0,
          scheduledDays: 1,
          reps: 1,
          lapses: 0,
          learningState: "review",
          lastReviewAt: "2026-06-05T00:00:00.000Z",
          lastRating: "good",
        },
        mastery: {
          userId: "user-1",
          knowledgeItemId: "kana-a",
          level: "learning",
          score: 0.25,
          totalAttempts: 1,
          correctAttempts: 1,
          distinctQuestionTypes: 1,
          delayedCorrectReviews: 0,
          currentRetention: 0.9,
          lastAttemptAt: "2026-06-05T00:00:00.000Z",
        },
      },
      occurredAt: "2026-06-05T00:00:00.000Z",
    };

    await upsertMemoryState(connection, event.result.memory);
    await upsertMasteryState(connection, event.result.mastery);
    await insertAnswerEvent(connection, event);

    expectOnDuplicate(calls[0]);
    expectOnDuplicate(calls[1]);
    expect(calls[2].sql).not.toMatch(/ON\s+DUPLICATE\s+KEY\s+UPDATE/i);
    expect(calls[2].params).toContain(JSON.stringify(event.answer));
    expect(calls[2].params).toContain(JSON.stringify(event.result));
  });

  it("uses the legacy progress upsert parameter shape", async () => {
    const { connection, calls } = createFakeConnection();

    await upsertLegacyProgressRecord(connection, {
      userId: "user-1",
      itemType: "kana",
      itemId: "kana-a",
      status: "familiar",
      correctCount: 3,
      wrongCount: 1,
      lastReviewedAt: "2026-06-05",
      nextReviewAt: "2026-06-06",
    });

    expect(calls[0].sql).toContain("INSERT INTO progress_records");
    expectOnDuplicate(calls[0]);
    expect(calls[0].params).toEqual([
      "user-1-kana-kana-a",
      "user-1",
      "kana",
      "kana-a",
      "familiar",
      3,
      1,
      "2026-06-05",
      "2026-06-06",
    ]);
  });

  it("uses the legacy kana mode progress upsert parameter shape", async () => {
    const { connection, calls } = createFakeConnection();

    await upsertLegacyKanaModeProgress(connection, {
      id: "mode-progress-1",
      userId: "user-1",
      itemId: "kana-a",
      mode: "recognition",
      status: "learning",
      srsLevel: 2,
      correctCount: 5,
      wrongCount: 1,
      streak: 3,
      lastPracticedAt: "2026-06-05",
      nextReviewAt: "2026-06-06",
    });

    expect(calls[0].sql).toContain("INSERT INTO kana_mode_progress");
    expectOnDuplicate(calls[0]);
    expect(calls[0].params).toEqual([
      "mode-progress-1",
      "user-1",
      "kana-a",
      "recognition",
      "learning",
      2,
      5,
      1,
      3,
      "2026-06-05",
      "2026-06-06",
    ]);
  });

  it("uses the legacy mistake upsert parameter shape", async () => {
    const { connection, calls } = createFakeConnection();

    await upsertLegacyMistakeRecord(connection, {
      id: "mistake-1",
      userId: "user-1",
      itemId: "kana-a",
      mode: "recognition",
      direction: "hiragana_to_romaji",
      wrongCount: 2,
      lastWrongAt: "2026-06-05",
      lastCorrectAt: null,
      active: 1,
    });

    expect(calls[0].sql).toContain("INSERT INTO mistake_records");
    expectOnDuplicate(calls[0]);
    expect(calls[0].params).toEqual([
      "mistake-1",
      "user-1",
      "kana-a",
      "recognition",
      "hiragana_to_romaji",
      2,
      "2026-06-05",
      null,
      1,
    ]);
  });

  it("uses the legacy pronunciation upsert parameter shape", async () => {
    const { connection, calls } = createFakeConnection();

    await upsertLegacyPronunciationProgress(connection, {
      id: "pronunciation-1",
      userId: "user-1",
      itemId: "kana-a",
      status: "steady",
      practiceCount: 4,
      lastPracticedAt: "2026-06-05",
      lastSelfRating: "steady",
    });

    expect(calls[0].sql).toContain("INSERT INTO pronunciation_progress");
    expectOnDuplicate(calls[0]);
    expect(calls[0].params).toEqual([
      "pronunciation-1",
      "user-1",
      "kana-a",
      "steady",
      4,
      "2026-06-05",
      "steady",
    ]);
  });
});
