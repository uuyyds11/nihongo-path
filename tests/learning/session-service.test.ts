import { describe, expect, it, vi } from "vitest";
import { createSessionServiceForTests } from "@/lib/learning/session-service";
import type {
  DailyGoalRecord,
  QuestionTemplateRecord,
  SessionTaskRecord,
  StudySessionRecord,
} from "@/lib/learning/core-types";

function session(overrides: Partial<StudySessionRecord> = {}): StudySessionRecord {
  return {
    id: "session-1",
    userId: "user-1",
    date: "2026-06-11",
    status: "active",
    targetMinutes: 15,
    startedAt: "2026-06-11T09:00:00.000Z",
    completedAt: null,
    summary: null,
    ...overrides,
  };
}

function task(
  orderIndex: number,
  overrides: Partial<SessionTaskRecord> = {},
): SessionTaskRecord {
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
    prompt: { hiragana: "あ" },
    answer: { accepted: ["a"] },
    sourceTaskId: null,
    availableAtOrder: null,
    result: null,
    completedAt: null,
    ...overrides,
  };
}

function template(
  id: string,
  questionType: QuestionTemplateRecord["questionType"],
): QuestionTemplateRecord {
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

function createHarness(options: {
  existingSession?: StudySessionRecord;
  tasks?: SessionTaskRecord[];
  answerCorrect?: boolean;
} = {}) {
  const storedTasks = options.tasks ?? [task(1), task(2, { segment: "summary" })];
  const goal: DailyGoalRecord = {
    userId: "user-1",
    targetMinutes: 15,
    updatedAt: "2026-06-11T09:00:00.000Z",
  };
  const repository = {
    getDailyGoal: vi.fn().mockResolvedValue(goal),
    upsertDailyGoal: vi.fn().mockResolvedValue(undefined),
    getTodaySession: vi.fn().mockResolvedValue(options.existingSession),
    getSessionById: vi.fn().mockResolvedValue(options.existingSession ?? session()),
    insertStudySession: vi.fn().mockResolvedValue(undefined),
    updateStudySessionSummary: vi.fn().mockResolvedValue(undefined),
    listSessionTasks: vi.fn().mockResolvedValue(storedTasks),
    getSessionTask: vi.fn().mockImplementation(async (_connection, taskId: string) =>
      storedTasks.find((item) => item.id === taskId),
    ),
    insertSessionTasks: vi.fn().mockResolvedValue(undefined),
    replaceSessionTasks: vi.fn().mockResolvedValue(undefined),
    updateSessionTaskResult: vi.fn().mockResolvedValue(undefined),
  };
  const planner = {
    loadPlanningInput: vi.fn().mockResolvedValue({
      dueItemIds: [],
      weakItemIds: [],
      nextLessonItemIds: [],
      knowledgeItems: [],
      questionTemplatesByItemId: new Map(),
    }),
    planDailySession: vi.fn().mockReturnValue(storedTasks),
  };
  const answer = {
    processAnswerInTransaction: vi.fn().mockImplementation(async () => ({
      eventId: "event-1",
      duplicate: false,
      isCorrect: options.answerCorrect ?? true,
      rating: options.answerCorrect === false ? "again" : "good",
      memory: {},
      mastery: {},
    })),
  };
  const content = {
    listQuestionTemplatesForItem: vi.fn().mockResolvedValue([
      template("kana-a-typed-recall", "typed_recall"),
      template("kana-a-audio-choice", "audio_choice"),
    ]),
  };
  const service = createSessionServiceForTests({
    repository,
    planner,
    answer,
    content,
    transaction: async (work) => work({}),
    createId: () => "session-new",
    now: () => new Date("2026-06-11T09:00:00.000Z"),
  });

  return { service, repository, planner, answer, content, storedTasks };
}

describe("session service", () => {
  it("returns an existing active session without rebuilding tasks", async () => {
    const existing = session();
    const { service, repository, planner, storedTasks } = createHarness({
      existingSession: existing,
    });

    await expect(
      service.getOrCreateTodaySession({ userId: "user-1", date: "2026-06-11" }),
    ).resolves.toEqual({
      session: existing,
      tasks: storedTasks,
      goal: expect.objectContaining({ targetMinutes: 15 }),
    });
    expect(planner.loadPlanningInput).not.toHaveBeenCalled();
    expect(repository.insertStudySession).not.toHaveBeenCalled();
  });

  it("persists a newly planned session and tasks", async () => {
    const { service, repository, planner, storedTasks } = createHarness();

    const result = await service.getOrCreateTodaySession({
      userId: "user-1",
      date: "2026-06-11",
    });

    expect(result.session.id).toBe("session-new");
    expect(result.tasks).toEqual(storedTasks);
    expect(result.goal.targetMinutes).toBe(15);
    expect(planner.loadPlanningInput).toHaveBeenCalled();
    expect(repository.insertStudySession).toHaveBeenCalledOnce();
    expect(repository.insertSessionTasks).toHaveBeenCalledWith(expect.anything(), storedTasks);
  });

  it("submits an answer and completes the task", async () => {
    const { service, repository, answer } = createHarness();

    const result = await service.submitSessionAnswer({
      userId: "user-1",
      sessionId: "session-1",
      taskId: "task-1",
      idempotencyKey: "key-1",
      submittedAnswer: "a",
      responseTimeMs: 900,
    });

    expect(answer.processAnswerInTransaction).toHaveBeenCalledOnce();
    expect(repository.updateSessionTaskResult).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: "task-1",
        status: "completed",
        result: expect.objectContaining({ idempotencyKey: "key-1", isCorrect: true }),
      }),
    );
    expect(result.feedback.kind).toBe("correct");
    expect(result.nextTask?.id).toBe("task-2");
  });

  it("returns a stored task result for duplicate idempotency keys", async () => {
    const completedTask = task(1, {
      status: "completed",
      completedAt: "2026-06-11T09:01:00.000Z",
      result: {
        idempotencyKey: "key-1",
        isCorrect: true,
        feedback: { kind: "correct", acceptedAnswer: "a", message: "回答正确。" },
      },
    });
    const { service, repository, answer } = createHarness({
      tasks: [completedTask, task(2, { segment: "summary" })],
    });

    const result = await service.submitSessionAnswer({
      userId: "user-1",
      sessionId: "session-1",
      taskId: "task-1",
      idempotencyKey: "key-1",
      submittedAnswer: "a",
      responseTimeMs: 900,
    });

    expect(result.feedback.kind).toBe("correct");
    expect(answer.processAnswerInTransaction).not.toHaveBeenCalled();
    expect(repository.updateSessionTaskResult).not.toHaveBeenCalled();
  });

  it("inserts a delayed retry after an incorrect answer", async () => {
    const tasks = [
      task(1),
      task(2, { knowledgeItemId: "kana-i" }),
      task(3, { knowledgeItemId: "kana-u" }),
      task(4, { segment: "summary" }),
    ];
    const { service, repository } = createHarness({ tasks, answerCorrect: false });

    const result = await service.submitSessionAnswer({
      userId: "user-1",
      sessionId: "session-1",
      taskId: "task-1",
      idempotencyKey: "key-wrong",
      submittedAnswer: "i",
      responseTimeMs: 1200,
    });

    expect(result.feedback).toMatchObject({ kind: "incorrect", willRetry: true });
    expect(repository.replaceSessionTasks).toHaveBeenCalledWith(
      expect.anything(),
      expect.arrayContaining([
        expect.objectContaining({
          segment: "retry",
          sourceTaskId: "task-1",
          questionType: "audio_choice",
        }),
      ]),
    );
  });

  it("completes a session once and returns a summary", async () => {
    const completed = task(1, {
      status: "completed",
      result: {
        idempotencyKey: "key-1",
        isCorrect: true,
        feedback: { kind: "correct", acceptedAnswer: "a", message: "回答正确。" },
      },
      completedAt: "2026-06-11T09:01:00.000Z",
    });
    const summaryTask = task(2, { segment: "summary" });
    const { service, repository } = createHarness({ tasks: [completed, summaryTask] });

    const result = await service.completeSession({
      userId: "user-1",
      sessionId: "session-1",
    });

    expect(result.session.status).toBe("completed");
    expect(result.summary).toMatchObject({
      completedTaskCount: 1,
      correctCount: 1,
      incorrectCount: 0,
      practicedItemIds: ["kana-a"],
    });
    expect(repository.updateStudySessionSummary).toHaveBeenCalledOnce();
  });
});
