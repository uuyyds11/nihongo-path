import { randomUUID } from "crypto";
import type { PoolConnection } from "mysql2/promise";
import { listPlacementQuestions } from "@/lib/db/repositories/content-repository";
import { listCurriculumTopics } from "@/lib/db/repositories/curriculum-repository";
import {
  getActivePlacementAttempt,
  getLearningPreference,
  getPlacementAnswerByIdempotencyKey,
  getPlacementAttempt,
  insertPlacementAnswer,
  insertPlacementAttempt,
  listPlacementAnswers,
  listRouteConfirmations,
  replaceRouteConfirmations,
  updatePlacementAttempt,
  upsertLearningPreference,
  upsertRouteConfirmations,
} from "@/lib/db/repositories/placement-repository";
import { withTransaction } from "@/lib/db/transaction";
import { evaluateAnswer } from "@/lib/learning/answer-evaluation";
import { selectNextAcrossSkills } from "@/lib/placement/question-selector";
import {
  recommendPlacement,
  summarizePlacementSkills,
} from "@/lib/placement/recommendation";
import { buildRouteSelection } from "@/lib/placement/route-preferences";
import type {
  LearningLevel,
  PlacementAnswerRecord,
  PlacementAttemptRecord,
  PlacementQuestion,
  UserLearningPreference,
} from "@/lib/placement/types";

const repository = {
  getActivePlacementAttempt,
  getPlacementAttempt,
  insertPlacementAttempt,
  updatePlacementAttempt,
  listPlacementAnswers,
  getPlacementAnswerByIdempotencyKey,
  insertPlacementAnswer,
  getLearningPreference,
  upsertLearningPreference,
  listRouteConfirmations,
  replaceRouteConfirmations,
  upsertRouteConfirmations,
};

const productionService = createPlacementService({
  repository,
  transaction: withTransaction,
  listQuestions: listPlacementQuestions,
  listTopics: listCurriculumTopics,
  createId: randomUUID,
  now: () => new Date(),
});

export const getOrCreatePlacement = productionService.getOrCreatePlacement;
export const submitPlacementAnswer = productionService.submitPlacementAnswer;
export const completePlacement = productionService.completePlacement;
export const saveManualLearningPath = productionService.saveManualLearningPath;
export const getLearningPath = productionService.getLearningPath;

type PlacementRepository<C> = typeof repository extends infer R
  ? {
      [K in keyof R]: R[K] extends (
        connection: PoolConnection,
        ...args: infer A
      ) => infer Result
        ? (connection: C, ...args: A) => Result
        : never;
    }
  : never;

interface PlacementServiceDependencies<C> {
  repository: PlacementRepository<C>;
  transaction<T>(work: (connection: C) => Promise<T>): Promise<T>;
  listQuestions(connection: C): Promise<PlacementQuestion[]>;
  listTopics(connection: C): ReturnType<typeof listCurriculumTopics>;
  createId(): string;
  now(): Date;
}

export function createPlacementServiceForTests<C>(
  dependencies: PlacementServiceDependencies<C>,
) {
  return createPlacementService(dependencies);
}

function createPlacementService<C>(
  dependencies: PlacementServiceDependencies<C>,
) {
  return {
    getOrCreatePlacement(input: { userId: string }) {
      return dependencies.transaction(async (connection) => {
        const questions = await dependencies.listQuestions(connection);
        let attempt =
          await dependencies.repository.getActivePlacementAttempt(
            connection,
            input.userId,
          );

        if (!attempt) {
          const now = dependencies.now().toISOString();
          attempt = {
            id: `placement-${dependencies.createId()}`,
            userId: input.userId,
            status: "active",
            recommendedLevel: null,
            recommendedTopicId: null,
            result: null,
            startedAt: now,
            completedAt: null,
            updatedAt: now,
          };
          await dependencies.repository.insertPlacementAttempt(
            connection,
            attempt,
          );
        }

        const answers = await dependencies.repository.listPlacementAnswers(
          connection,
          attempt.id,
        );
        return {
          attempt,
          question: selectNextAcrossSkills(questions, answers),
          answeredCount: answers.length,
          maximumCount: 25,
        };
      });
    },

    submitPlacementAnswer(input: {
      userId: string;
      attemptId: string;
      questionTemplateId: string;
      submittedAnswer: unknown;
      uncertain: boolean;
      responseTimeMs: number;
      idempotencyKey: string;
    }) {
      return dependencies.transaction(async (connection) => {
        const duplicate =
          await dependencies.repository.getPlacementAnswerByIdempotencyKey(
            connection,
            input.idempotencyKey,
          );
        const questions = await dependencies.listQuestions(connection);
        const attempt = await requireActiveAttempt(
          dependencies,
          connection,
          input.attemptId,
          input.userId,
        );

        if (duplicate) {
          const answers =
            await dependencies.repository.listPlacementAnswers(
              connection,
              attempt.id,
            );
          return answerResponse(duplicate, questions, answers);
        }

        const question = questions.find(
          (item) =>
            item.questionTemplateId === input.questionTemplateId,
        );
        if (!question) throw new Error("测评题目不存在。");

        const evaluated = evaluateAnswer(
          { accepted: acceptedAnswers(question.answer) },
          input.submittedAnswer,
        );
        const now = dependencies.now().toISOString();
        const record: PlacementAnswerRecord = {
          id: `placement-answer-${dependencies.createId()}`,
          attemptId: attempt.id,
          userId: input.userId,
          questionTemplateId: question.questionTemplateId,
          knowledgeItemId: question.knowledgeItemId,
          level: question.level,
          skill: question.skill,
          difficulty: question.difficulty,
          isCorrect: evaluated.isCorrect,
          uncertain: input.uncertain,
          responseTimeMs: Math.max(0, input.responseTimeMs),
          answer: {
            submitted: input.submittedAnswer,
            normalized: evaluated.normalizedAnswer,
          },
          occurredAt: now,
          idempotencyKey: input.idempotencyKey,
        };
        await dependencies.repository.insertPlacementAnswer(
          connection,
          record,
        );
        const answers = [
          ...(await dependencies.repository.listPlacementAnswers(
            connection,
            attempt.id,
          )),
        ];
        if (!answers.some((answer) => answer.id === record.id)) {
          answers.push(record);
        }
        return answerResponse(record, questions, answers);
      });
    },

    completePlacement(input: { userId: string; attemptId: string }) {
      return dependencies.transaction(async (connection) => {
        const attempt = await requireAttempt(
          dependencies,
          connection,
          input.attemptId,
          input.userId,
        );
        if (attempt.status === "completed" && attempt.result) {
          return {
            attempt,
            result: attempt.result,
            preference:
              await dependencies.repository.getLearningPreference(
                connection,
                input.userId,
              ),
          };
        }

        const [answers, topics] = await Promise.all([
          dependencies.repository.listPlacementAnswers(
            connection,
            attempt.id,
          ),
          dependencies.listTopics(connection),
        ]);
        const skills = summarizePlacementSkills(answers);
        const skillLevels = Object.fromEntries(
          skills.map((skill) => [skill.skill, skill.highestStableLevel]),
        ) as Parameters<typeof recommendPlacement>[0]["skillLevels"];
        const topicIdsByLevel = Object.fromEntries(
          topics
            .filter((topic) => topic.orderIndex === 1)
            .map((topic) => [topic.courseCode, topic.id]),
        );
        const result = recommendPlacement({
          skillLevels,
          answeredCount: answers.length,
          topicIdsByLevel,
          skills,
        });
        const now = dependencies.now().toISOString();
        const completedAttempt: PlacementAttemptRecord = {
          ...attempt,
          status: "completed",
          recommendedLevel: result.recommendedLevel,
          recommendedTopicId: result.recommendedTopicId,
          result,
          completedAt: now,
          updatedAt: now,
        };
        const selection = buildRouteSelection({
          userId: input.userId,
          level: result.recommendedLevel,
          startMode: "placement",
          topics,
          placementAttemptId: attempt.id,
          now,
        });

        await dependencies.repository.updatePlacementAttempt(
          connection,
          completedAttempt,
        );
        await dependencies.repository.upsertLearningPreference(
          connection,
          selection.preference,
        );
        await dependencies.repository.replaceRouteConfirmations(
          connection,
          input.userId,
          selection.confirmations,
        );
        return {
          attempt: completedAttempt,
          result,
          preference: selection.preference,
        };
      });
    },

    saveManualLearningPath(input: {
      userId: string;
      level: LearningLevel;
      startMode?: UserLearningPreference["startMode"];
    }) {
      return dependencies.transaction(async (connection) => {
        const topics = await dependencies.listTopics(connection);
        const selection = buildRouteSelection({
          userId: input.userId,
          level: input.level,
          startMode:
            input.startMode ?? (input.level === "kana" ? "zero" : "manual"),
          topics,
          now: dependencies.now().toISOString(),
        });
        await dependencies.repository.upsertLearningPreference(
          connection,
          selection.preference,
        );
        await dependencies.repository.replaceRouteConfirmations(
          connection,
          input.userId,
          selection.confirmations,
        );
        return selection;
      });
    },

    getLearningPath(input: { userId: string }) {
      return dependencies.transaction(async (connection) => ({
        preference:
          (await dependencies.repository.getLearningPreference(
            connection,
            input.userId,
          )) ?? null,
        confirmations:
          await dependencies.repository.listRouteConfirmations(
            connection,
            input.userId,
          ),
      }));
    },
  };
}

async function requireAttempt<C>(
  dependencies: PlacementServiceDependencies<C>,
  connection: C,
  attemptId: string,
  userId: string,
) {
  const attempt = await dependencies.repository.getPlacementAttempt(
    connection,
    attemptId,
    userId,
  );
  if (!attempt) throw new Error("测评记录不存在。");
  return attempt;
}

async function requireActiveAttempt<C>(
  dependencies: PlacementServiceDependencies<C>,
  connection: C,
  attemptId: string,
  userId: string,
) {
  const attempt = await requireAttempt(
    dependencies,
    connection,
    attemptId,
    userId,
  );
  if (attempt.status !== "active") throw new Error("本次测评已经结束。");
  return attempt;
}

function acceptedAnswers(answer: Record<string, unknown>): unknown[] {
  return Array.isArray(answer.accepted) ? answer.accepted : [];
}

function answerResponse(
  answer: PlacementAnswerRecord,
  questions: PlacementQuestion[],
  answers: PlacementAnswerRecord[],
) {
  const question = selectNextAcrossSkills(questions, answers);
  return {
    answer,
    question,
    answeredCount: answers.length,
    maximumCount: 25,
    completed: question === null,
  };
}
