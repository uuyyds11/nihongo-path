import type { PoolConnection } from "mysql2/promise";
import {
  getListeningLessonProgress,
  upsertListeningLessonProgress,
} from "@/lib/db/repositories/listening-lesson-repository";
import { withTransaction } from "@/lib/db/transaction";
import {
  applyListeningLessonAction,
  completeListeningLessonStage,
  createListeningLessonProgress,
  listeningLessonStages,
  type ListeningLessonAction,
  type ListeningLessonProgress,
  type ListeningLessonStage,
} from "@/lib/learning/listening-lesson";

type ListeningLessonRepository<C> = {
  get(connection: C, userId: string, knowledgeItemId: string): Promise<ListeningLessonProgress | undefined>;
  upsert(connection: C, progress: ListeningLessonProgress): Promise<void>;
};

type ListeningLessonServiceDependencies<C> = {
  repository: ListeningLessonRepository<C>;
  transaction<T>(work: (connection: C) => Promise<T>): Promise<T>;
  now(): Date;
};

const productionService = createListeningLessonService<PoolConnection>({
  repository: {
    get: getListeningLessonProgress,
    upsert: upsertListeningLessonProgress,
  },
  transaction: withTransaction,
  now: () => new Date(),
});

export function getListeningLesson(input: { userId: string; knowledgeItemId: string }) {
  return productionService.get(input);
}

export function recordListeningLessonAction(input: {
  userId: string;
  knowledgeItemId: string;
  action: ListeningLessonAction;
}) {
  return productionService.recordAction(input);
}

export function completeListeningStage(input: {
  userId: string;
  knowledgeItemId: string;
  expectedStage: ListeningLessonStage;
}) {
  return productionService.completeStage(input);
}

export function completeListeningLesson(input: {
  userId: string;
  knowledgeItemId: string;
  assessment: "steady" | "needs_practice";
}) {
  return productionService.complete(input);
}

export function createListeningLessonServiceForTests<C>(
  dependencies: ListeningLessonServiceDependencies<C>,
) {
  return createListeningLessonService(dependencies);
}

function createListeningLessonService<C>(dependencies: ListeningLessonServiceDependencies<C>) {
  async function loadOrCreate(connection: C, userId: string, knowledgeItemId: string) {
    const existing = await dependencies.repository.get(connection, userId, knowledgeItemId);
    if (existing) return { progress: existing, created: false };

    const progress = createListeningLessonProgress({
      userId,
      knowledgeItemId,
      now: dependencies.now().toISOString(),
    });
    await dependencies.repository.upsert(connection, progress);
    return { progress, created: true };
  }

  return {
    get(input: { userId: string; knowledgeItemId: string }) {
      return dependencies.transaction(async (connection) =>
        (await loadOrCreate(connection, input.userId, input.knowledgeItemId)).progress,
      );
    },

    recordAction(input: {
      userId: string;
      knowledgeItemId: string;
      action: ListeningLessonAction;
    }) {
      return dependencies.transaction(async (connection) => {
        const { progress } = await loadOrCreate(connection, input.userId, input.knowledgeItemId);
        const updated = applyListeningLessonAction(
          progress,
          input.action,
          dependencies.now().toISOString(),
        );
        if (updated !== progress) await dependencies.repository.upsert(connection, updated);
        return updated;
      });
    },

    completeStage(input: {
      userId: string;
      knowledgeItemId: string;
      expectedStage: ListeningLessonStage;
    }) {
      return dependencies.transaction(async (connection) => {
        const { progress } = await loadOrCreate(connection, input.userId, input.knowledgeItemId);
        const currentIndex = listeningLessonStages.indexOf(progress.currentStage);
        const expectedIndex = listeningLessonStages.indexOf(input.expectedStage);
        if (currentIndex > expectedIndex) return progress;

        const updated = completeListeningLessonStage(
          progress,
          input.expectedStage,
          dependencies.now().toISOString(),
        );
        if (updated !== progress) await dependencies.repository.upsert(connection, updated);
        return updated;
      });
    },

    complete(input: {
      userId: string;
      knowledgeItemId: string;
      assessment: "steady" | "needs_practice";
    }) {
      return dependencies.transaction(async (connection) => {
        const { progress } = await loadOrCreate(connection, input.userId, input.knowledgeItemId);
        if (progress.currentStage !== "completed") {
          throw new Error("Listening lesson is incomplete.");
        }
        return { progress, assessment: input.assessment };
      });
    },
  };
}
