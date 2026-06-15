import type { QuestionTemplateRecord, SessionTaskRecord } from "@/lib/learning/core-types";

export function insertDelayedRetry(input: {
  tasks: SessionTaskRecord[];
  sourceTask: SessionTaskRecord;
  alternateTemplates: QuestionTemplateRecord[];
  now: string;
}): { tasks: SessionTaskRecord[]; retryTask: SessionTaskRecord | null } {
  if (input.sourceTask.knowledgeItemId === null || input.sourceTask.questionType === null) {
    return { tasks: input.tasks, retryTask: null };
  }

  const alternateTemplate = input.alternateTemplates
    .filter(
      (template) =>
        template.active &&
        template.primaryKnowledgeItemId === input.sourceTask.knowledgeItemId &&
        template.questionType !== input.sourceTask.questionType
    )
    .sort((left, right) => left.difficulty - right.difficulty || left.id.localeCompare(right.id))[0];

  if (!alternateTemplate) {
    return { tasks: input.tasks, retryTask: null };
  }

  const desiredOrder = input.sourceTask.orderIndex + 3;
  const summaryOrder = input.tasks.find((task) => task.segment === "summary")?.orderIndex;
  const insertOrder =
    summaryOrder === undefined ? desiredOrder : Math.min(desiredOrder, summaryOrder);
  const retryTask: SessionTaskRecord = {
    id: `${input.sourceTask.id}-retry`,
    sessionId: input.sourceTask.sessionId,
    userId: input.sourceTask.userId,
    orderIndex: insertOrder,
    segment: "retry",
    status: "pending",
    knowledgeItemId: alternateTemplate.primaryKnowledgeItemId,
    questionTemplateId: alternateTemplate.id,
    questionType: alternateTemplate.questionType,
    prompt: alternateTemplate.prompt,
    answer: alternateTemplate.answer,
    sourceTaskId: input.sourceTask.id,
    availableAtOrder: insertOrder,
    result: null,
    completedAt: null,
  };
  const withRetry = [
    ...input.tasks.filter((task) => task.orderIndex < insertOrder),
    retryTask,
    ...input.tasks.filter((task) => task.orderIndex >= insertOrder),
  ].map((task, index) => ({
    ...task,
    orderIndex: index + 1,
  }));
  const renumberedRetryTask =
    withRetry.find((task) => task.id === retryTask.id) ?? retryTask;

  return {
    tasks: withRetry,
    retryTask: renumberedRetryTask,
  };
}
