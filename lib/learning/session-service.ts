import { randomUUID } from "crypto";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import {
  getKnowledgeItem,
  mapKnowledgeItemRow,
  mapQuestionTemplateRow,
  listQuestionTemplatesForItem,
} from "@/lib/db/repositories/content-repository";
import {
  getNextCurriculumLesson,
  listConfirmationSampleItemIds,
  listCurriculumTopicProgress,
} from "@/lib/db/repositories/curriculum-repository";
import {
  getLearningPreference,
  listRouteConfirmations,
} from "@/lib/db/repositories/placement-repository";
import {
  getDailyGoal,
  getSessionById,
  getSessionTask,
  getTodaySession,
  insertSessionTasks,
  insertStudySession,
  listSessionTasks,
  replaceSessionTasks,
  updateSessionTaskResult,
  updateStudySessionSummary,
  upsertDailyGoal,
} from "@/lib/db/repositories/session-repository";
import { withTransaction } from "@/lib/db/transaction";
import {
  processAnswerInTransaction,
  type SubmitAnswerInput,
  type SubmitAnswerResult,
} from "@/lib/learning/answer-service";
import type {
  AnswerFeedbackRecord,
  DailyGoalRecord,
  KnowledgeItemRecord,
  QuestionTemplateRecord,
  SessionSummaryRecord,
  SessionTaskRecord,
  StudySessionRecord,
} from "@/lib/learning/core-types";
import { coerceDailyGoalMinutes, defaultDailyGoalMinutes } from "@/lib/learning/daily-goal";
import { createAnswerFeedback } from "@/lib/learning/session-feedback";
import {
  planDailySession,
  type PlanDailySessionInput,
} from "@/lib/learning/session-planner";
import { insertDelayedRetry } from "@/lib/learning/session-retry";
import {
  buildCourseUnlockState,
  jlptCourseOrder,
} from "@/lib/learning/course-unlock";
import { applyConfirmationResult } from "@/lib/placement/route-preferences";
import { upsertRouteConfirmations } from "@/lib/db/repositories/placement-repository";

type PlanningData = Pick<
  PlanDailySessionInput,
  "dueItemIds" | "weakItemIds" | "knowledgeItems" | "questionTemplatesByItemId"
  | "nextLessonItemIds" | "confirmationItemIds"
>;

type SessionRepository<C> = {
  getDailyGoal(connection: C, userId: string): Promise<DailyGoalRecord | undefined>;
  upsertDailyGoal(connection: C, goal: DailyGoalRecord): Promise<void>;
  getTodaySession(
    connection: C,
    userId: string,
    date: string,
  ): Promise<StudySessionRecord | undefined>;
  getSessionById(connection: C, sessionId: string): Promise<StudySessionRecord | undefined>;
  insertStudySession(connection: C, session: StudySessionRecord): Promise<void>;
  updateStudySessionSummary(connection: C, session: StudySessionRecord): Promise<void>;
  listSessionTasks(connection: C, sessionId: string): Promise<SessionTaskRecord[]>;
  getSessionTask(connection: C, taskId: string): Promise<SessionTaskRecord | undefined>;
  insertSessionTasks(connection: C, tasks: SessionTaskRecord[]): Promise<void>;
  replaceSessionTasks(connection: C, tasks: SessionTaskRecord[]): Promise<void>;
  updateSessionTaskResult(connection: C, task: SessionTaskRecord): Promise<void>;
};

type PlannerDependency<C> = {
  loadPlanningInput(connection: C, userId: string, now: Date): Promise<PlanningData>;
  planDailySession(input: PlanDailySessionInput): SessionTaskRecord[];
};

type AnswerDependency<C> = {
  processAnswerInTransaction(connection: C, input: SubmitAnswerInput): Promise<SubmitAnswerResult>;
};

type ContentDependency<C> = {
  listQuestionTemplatesForItem(
    connection: C,
    knowledgeItemId: string,
  ): Promise<QuestionTemplateRecord[]>;
};

type ConfirmationDependency<C> = {
  recordResult(
    connection: C,
    userId: string,
    knowledgeItemId: string,
    isCorrect: boolean,
    occurredAt: string,
  ): Promise<void>;
};

type SessionServiceDependencies<C> = {
  repository: SessionRepository<C>;
  planner: PlannerDependency<C>;
  answer: AnswerDependency<C>;
  content: ContentDependency<C>;
  confirmation?: ConfirmationDependency<C>;
  transaction<T>(work: (connection: C) => Promise<T>): Promise<T>;
  createId(): string;
  now(): Date;
};

const productionRepository: SessionRepository<PoolConnection> = {
  getDailyGoal,
  upsertDailyGoal,
  getTodaySession,
  getSessionById,
  insertStudySession,
  updateStudySessionSummary,
  listSessionTasks,
  getSessionTask,
  insertSessionTasks,
  replaceSessionTasks,
  updateSessionTaskResult,
};

const productionPlanner: PlannerDependency<PoolConnection> = {
  loadPlanningInput,
  planDailySession,
};

const productionAnswer: AnswerDependency<PoolConnection> = {
  processAnswerInTransaction,
};

const productionContent: ContentDependency<PoolConnection> = {
  listQuestionTemplatesForItem,
};

const productionConfirmation: ConfirmationDependency<PoolConnection> = {
  async recordResult(
    connection,
    userId,
    knowledgeItemId,
    isCorrect,
    occurredAt,
  ) {
    const item = await getKnowledgeItem(connection, knowledgeItemId);
    if (!item) return;
    const confirmations = await listRouteConfirmations(connection, userId);
    const confirmation = confirmations.find(
      (record) => record.scopeId === item.topicId,
    );
    if (!confirmation) return;
    await upsertRouteConfirmations(connection, [
      applyConfirmationResult(confirmation, isCorrect, occurredAt),
    ]);
  },
};

const productionService = createSessionService({
  repository: productionRepository,
  planner: productionPlanner,
  answer: productionAnswer,
  content: productionContent,
  confirmation: productionConfirmation,
  transaction: withTransaction,
  createId: () => `session-${randomUUID()}`,
  now: () => new Date(),
});

export function getOrCreateTodaySession(input: {
  userId: string;
  date?: string;
}): Promise<{
  session: StudySessionRecord;
  tasks: SessionTaskRecord[];
  goal: DailyGoalRecord;
}> {
  return productionService.getOrCreateTodaySession(input);
}

export function updateDailyGoal(input: {
  userId: string;
  targetMinutes: unknown;
}): Promise<DailyGoalRecord> {
  return productionService.updateDailyGoal(input);
}

export function submitSessionAnswer(input: {
  userId: string;
  sessionId: string;
  taskId: string;
  idempotencyKey: string;
  submittedAnswer: unknown;
  responseTimeMs: number;
}): Promise<{
  task: SessionTaskRecord;
  feedback: AnswerFeedbackRecord;
  nextTask: SessionTaskRecord | null;
  completed: boolean;
}> {
  return productionService.submitSessionAnswer(input);
}

export function completeSession(input: {
  userId: string;
  sessionId: string;
}): Promise<{ session: StudySessionRecord; summary: SessionSummaryRecord }> {
  return productionService.completeSession(input);
}

export function createSessionServiceForTests<C>(dependencies: SessionServiceDependencies<C>) {
  return createSessionService(dependencies);
}

function createSessionService<C>(dependencies: SessionServiceDependencies<C>) {
  return {
    getOrCreateTodaySession(input: { userId: string; date?: string }) {
      return dependencies.transaction(async (connection) => {
        const now = dependencies.now();
        const date = input.date ?? now.toISOString().slice(0, 10);
        const goal =
          (await dependencies.repository.getDailyGoal(connection, input.userId)) ??
          createDefaultGoal(input.userId, now);
        const existing = await dependencies.repository.getTodaySession(
          connection,
          input.userId,
          date,
        );

        if (existing) {
          return {
            session: existing,
            tasks: await dependencies.repository.listSessionTasks(connection, existing.id),
            goal,
          };
        }

        const id = dependencies.createId();
        const session: StudySessionRecord = {
          id,
          userId: input.userId,
          date,
          status: "active",
          targetMinutes: goal.targetMinutes,
          startedAt: now.toISOString(),
          completedAt: null,
          summary: null,
        };
        const planningData = await dependencies.planner.loadPlanningInput(
          connection,
          input.userId,
          now,
        );
        const tasks = dependencies.planner.planDailySession({
          sessionId: id,
          userId: input.userId,
          targetMinutes: goal.targetMinutes,
          date,
          now: now.toISOString(),
          ...planningData,
        });

        await dependencies.repository.insertStudySession(connection, session);
        await dependencies.repository.insertSessionTasks(connection, tasks);

        return { session, tasks, goal };
      });
    },

    updateDailyGoal(input: { userId: string; targetMinutes: unknown }) {
      return dependencies.transaction(async (connection) => {
        const goal: DailyGoalRecord = {
          userId: input.userId,
          targetMinutes: coerceDailyGoalMinutes(input.targetMinutes),
          updatedAt: dependencies.now().toISOString(),
        };

        await dependencies.repository.upsertDailyGoal(connection, goal);
        return goal;
      });
    },

    submitSessionAnswer(input: {
      userId: string;
      sessionId: string;
      taskId: string;
      idempotencyKey: string;
      submittedAnswer: unknown;
      responseTimeMs: number;
    }) {
      return dependencies.transaction(async (connection) => {
        const session = await requireActiveSession(
          dependencies.repository,
          connection,
          input.sessionId,
          input.userId,
        );
        const task = await dependencies.repository.getSessionTask(connection, input.taskId);

        if (!task || task.sessionId !== session.id || task.userId !== input.userId) {
          throw new Error("Session task not found.");
        }
        if (task.segment === "summary" || task.questionType === null || task.knowledgeItemId === null) {
          throw new Error("This task does not accept answers.");
        }
        if (task.result) {
          if (task.result.idempotencyKey !== input.idempotencyKey) {
            throw new Error("Session task is already completed.");
          }

          const tasks = await dependencies.repository.listSessionTasks(connection, session.id);
          return answerResponse(task, task.result.feedback, tasks);
        }

        const answerResult = await dependencies.answer.processAnswerInTransaction(connection, {
          idempotencyKey: input.idempotencyKey,
          userId: input.userId,
          knowledgeItemId: task.knowledgeItemId,
          questionTemplateId: task.questionTemplateId,
          questionType: task.questionType,
          phase: phaseForSegment(task.segment),
          evaluation: {
            source: "server",
            submittedAnswer: input.submittedAnswer,
            acceptedAnswers: acceptedAnswers(task.answer),
          },
          responseTimeMs: validResponseTime(input.responseTimeMs),
          usedHint: false,
          uncertain: false,
          questionDifficulty: 1,
          occurredAt: dependencies.now().toISOString(),
        });
        const completedAt = dependencies.now().toISOString();
        if (task.segment === "confirmation") {
          await dependencies.confirmation?.recordResult(
            connection,
            input.userId,
            task.knowledgeItemId,
            answerResult.isCorrect,
            completedAt,
          );
        }
        let tasks = await dependencies.repository.listSessionTasks(connection, session.id);
        const completedTask: SessionTaskRecord = {
          ...task,
          status: "completed",
          completedAt,
          result: {
            idempotencyKey: input.idempotencyKey,
            isCorrect: answerResult.isCorrect,
            feedback: createAnswerFeedback({
              isCorrect: answerResult.isCorrect,
              submittedAnswer: input.submittedAnswer,
              answer: task.answer,
              willRetry: false,
            }),
          },
        };

        tasks = tasks.map((item) => (item.id === task.id ? completedTask : item));

        if (!answerResult.isCorrect) {
          const alternateTemplates =
            await dependencies.content.listQuestionTemplatesForItem(
              connection,
              task.knowledgeItemId,
            );
          const retry = insertDelayedRetry({
            tasks,
            sourceTask: completedTask,
            alternateTemplates,
            now: completedAt,
          });
          const willRetry = retry.retryTask !== null;
          const feedback = createAnswerFeedback({
            isCorrect: false,
            submittedAnswer: input.submittedAnswer,
            answer: task.answer,
            willRetry,
          });
          const completedWithFeedback = {
            ...completedTask,
            result: {
              ...completedTask.result!,
              feedback,
            },
          };
          tasks = retry.tasks.map((item) =>
            item.id === task.id ? completedWithFeedback : item,
          );
          await dependencies.repository.replaceSessionTasks(connection, tasks);
          return answerResponse(completedWithFeedback, feedback, tasks);
        }

        await dependencies.repository.updateSessionTaskResult(connection, completedTask);
        return answerResponse(completedTask, completedTask.result!.feedback, tasks);
      });
    },

    completeSession(input: { userId: string; sessionId: string }) {
      return dependencies.transaction(async (connection) => {
        const session = await dependencies.repository.getSessionById(
          connection,
          input.sessionId,
        );

        if (!session || session.userId !== input.userId) {
          throw new Error("Study session not found.");
        }
        if (session.status === "completed" && session.summary) {
          return { session, summary: session.summary };
        }

        const tasks = await dependencies.repository.listSessionTasks(connection, session.id);
        const summary = summarizeTasks(tasks);
        const completedSession: StudySessionRecord = {
          ...session,
          status: "completed",
          completedAt: dependencies.now().toISOString(),
          summary,
        };

        await dependencies.repository.updateStudySessionSummary(connection, completedSession);
        return { session: completedSession, summary };
      });
    },
  };
}

function createDefaultGoal(userId: string, now: Date): DailyGoalRecord {
  return {
    userId,
    targetMinutes: defaultDailyGoalMinutes,
    updatedAt: now.toISOString(),
  };
}

async function requireActiveSession<C>(
  repository: SessionRepository<C>,
  connection: C,
  sessionId: string,
  userId: string,
): Promise<StudySessionRecord> {
  const session = await repository.getSessionById(connection, sessionId);

  if (!session || session.userId !== userId) {
    throw new Error("Study session not found.");
  }
  if (session.status !== "active") {
    throw new Error("Study session is already completed.");
  }

  return session;
}

function answerResponse(
  task: SessionTaskRecord,
  feedback: AnswerFeedbackRecord,
  tasks: SessionTaskRecord[],
) {
  const nextTask =
    tasks.find(
      (item) =>
        item.status === "pending" &&
        item.id !== task.id &&
        item.orderIndex > task.orderIndex,
    ) ?? null;
  const completed = !tasks.some(
    (item) => item.segment !== "summary" && item.status === "pending",
  );

  return { task, feedback, nextTask, completed };
}

function acceptedAnswers(answer: Record<string, unknown> | null): unknown[] {
  return Array.isArray(answer?.accepted) ? answer.accepted : [];
}

function validResponseTime(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function phaseForSegment(
  segment: SessionTaskRecord["segment"],
): SubmitAnswerInput["phase"] {
  if (segment === "warmup" || segment === "retry") {
    return "review";
  }
  if (segment === "reinforcement") {
    return "reinforcement";
  }
  if (segment === "confirmation") {
    return "free_practice";
  }
  return "lesson";
}

function summarizeTasks(tasks: SessionTaskRecord[]): SessionSummaryRecord {
  const completedTasks = tasks.filter(
    (task) => task.segment !== "summary" && task.status === "completed" && task.result,
  );
  const practicedItemIds = [
    ...new Set(
      completedTasks
        .map((task) => task.knowledgeItemId)
        .filter((itemId): itemId is string => itemId !== null),
    ),
  ];
  const weakItemIds = [
    ...new Set(
      completedTasks
        .filter((task) => task.result?.isCorrect === false)
        .map((task) => task.knowledgeItemId)
        .filter((itemId): itemId is string => itemId !== null),
    ),
  ];

  return {
    completedTaskCount: completedTasks.length,
    correctCount: completedTasks.filter((task) => task.result?.isCorrect === true).length,
    incorrectCount: completedTasks.filter((task) => task.result?.isCorrect === false).length,
    practicedItemIds,
    weakItemIds,
    retryTaskCount: completedTasks.filter((task) => task.segment === "retry").length,
    nextAction: weakItemIds.length > 0 ? "明天先复习薄弱项。" : "明天继续下一轮学习。",
  };
}

async function loadPlanningInput(
  connection: PoolConnection,
  userId: string,
  now: Date,
): Promise<PlanningData> {
  const preference = await getLearningPreference(connection, userId);
  const [knowledgeRows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, topicId, kind, slug, title, contentJson, difficulty, primarySkill, active
     FROM knowledge_items
     WHERE active = 1
     ORDER BY topicId ASC, difficulty ASC, id ASC`,
  );
  const [templateRows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, primaryKnowledgeItemId, questionType, promptJson, answerJson,
            explanationId, difficulty, active
     FROM question_templates
     WHERE active = 1
     ORDER BY primaryKnowledgeItemId ASC, difficulty ASC, id ASC`,
  );
  const [dueRows] = await connection.execute<(RowDataPacket & { knowledgeItemId: string })[]>(
    `SELECT knowledgeItemId
     FROM memory_states
     WHERE userId = ? AND dueAt <= ?
     ORDER BY dueAt ASC`,
    [userId, now],
  );
  const [weakRows] = await connection.execute<(RowDataPacket & { knowledgeItemId: string })[]>(
    `SELECT knowledgeItemId
     FROM mastery_states
     WHERE userId = ? AND level IN ('learning', 'familiar')
     ORDER BY score ASC, lastAttemptAt ASC`,
    [userId],
  );
  const questionTemplatesByItemId = new Map<string, QuestionTemplateRecord[]>();
  const topicProgress = await listCurriculumTopicProgress(connection, userId);
  const allowedTopicIds = preference
    ? [
        preference.currentTopicId ??
          topicProgress
            .filter((topic) => topic.courseCode === preference.currentLevel)
            .sort((left, right) => left.orderIndex - right.orderIndex)[0]?.id,
      ].filter((topicId): topicId is string => Boolean(topicId))
    : selectAllowedNewLessonTopicIds(topicProgress);
  const confirmations = preference
    ? await listRouteConfirmations(connection, userId)
    : [];
  const confirmationItemIds = await listConfirmationSampleItemIds(
    connection,
    userId,
    confirmations
      .filter((item) => item.status === "pending_confirmation")
      .map((item) => item.scopeId),
    3,
  );
  const nextLesson = await getNextCurriculumLesson(
    connection,
    userId,
    allowedTopicIds,
  );

  for (const row of templateRows) {
    const template = mapQuestionTemplateRow(row);
    const templates = questionTemplatesByItemId.get(template.primaryKnowledgeItemId) ?? [];
    templates.push(template);
    questionTemplatesByItemId.set(template.primaryKnowledgeItemId, templates);
  }

  return {
    dueItemIds: dueRows.map((row) => String(row.knowledgeItemId)),
    weakItemIds: weakRows.map((row) => String(row.knowledgeItemId)),
    confirmationItemIds,
    nextLessonItemIds:
      nextLesson?.knowledgeItemIds ??
      knowledgeRows
        .map(mapKnowledgeItemRow)
        .filter((item) => item.kind === "kana")
        .map((item) => item.id),
    knowledgeItems: knowledgeRows.map(mapKnowledgeItemRow) as KnowledgeItemRecord[],
    questionTemplatesByItemId,
  };
}

function selectAllowedNewLessonTopicIds(
  topics: Awaited<ReturnType<typeof listCurriculumTopicProgress>>,
): string[] {
  const unlock = buildCourseUnlockState({
    kanaComplete: true,
    topics,
  });
  for (const courseCode of jlptCourseOrder) {
    const currentTopic = topics
      .filter((topic) => topic.courseCode === courseCode)
      .sort((left, right) => left.orderIndex - right.orderIndex)
      .find((topic) => {
        const state = unlock.topicStates[topic.code];
        return state === "current" || state === "in_progress";
      });
    if (currentTopic) return [currentTopic.id];
  }
  return [];
}
