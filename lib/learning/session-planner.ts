import type {
  DailyGoalMinutes,
  KnowledgeItemRecord,
  QuestionTemplateRecord,
  SessionTaskRecord,
  SessionTaskSegment,
} from "@/lib/learning/core-types";

export interface PlanDailySessionInput {
  sessionId: string;
  userId: string;
  targetMinutes: DailyGoalMinutes;
  date: string;
  now: string;
  dueItemIds: string[];
  weakItemIds: string[];
  confirmationItemIds?: string[];
  nextLessonItemIds: string[];
  knowledgeItems: KnowledgeItemRecord[];
  questionTemplatesByItemId: Map<string, QuestionTemplateRecord[]>;
}

type TaskSeed = {
  segment: Exclude<SessionTaskSegment, "summary">;
  itemId: string;
  template: QuestionTemplateRecord;
};

export function planDailySession(input: PlanDailySessionInput): SessionTaskRecord[] {
  const questionBudget = questionBudgetFor(input.targetMinutes);
  const activeItems = input.knowledgeItems.filter((item) => item.active);
  const activeItemIds = new Set(activeItems.map((item) => item.id));
  const dueIds = uniqueKnownIds(input.dueItemIds, activeItemIds);
  const weakIds = uniqueKnownIds(input.weakItemIds, activeItemIds).filter((id) => !dueIds.includes(id));
  const seeds: TaskSeed[] = [];

  for (const itemId of [...dueIds, ...weakIds]) {
    const template = firstActiveTemplate(input.questionTemplatesByItemId.get(itemId));

    if (template) {
      seeds.push({ segment: "warmup", itemId, template });
    }

    if (seeds.length >= questionBudget) {
      return withSummary(input, seeds.slice(0, questionBudget));
    }
  }

  const usedItemIds = new Set(seeds.map((seed) => seed.itemId));
  const confirmationLimit = confirmationBudgetFor(input.targetMinutes);
  const confirmationIds = uniqueKnownIds(
    input.confirmationItemIds ?? [],
    activeItemIds,
  ).filter((id) => !usedItemIds.has(id));

  for (const itemId of confirmationIds.slice(0, confirmationLimit)) {
    if (seeds.length >= questionBudget) break;
    const template = firstActiveTemplate(
      input.questionTemplatesByItemId.get(itemId),
    );
    if (template) {
      seeds.push({ segment: "confirmation", itemId, template });
      usedItemIds.add(itemId);
    }
  }

  const lessonBudget = Math.min(lessonBudgetFor(input.targetMinutes), questionBudget - seeds.length);
  const orderedLessonItems = input.nextLessonItemIds
    .map((itemId) => activeItems.find((item) => item.id === itemId))
    .filter((item): item is KnowledgeItemRecord => item !== undefined);

  for (const item of orderedLessonItems) {
    if (seeds.length >= questionBudget || lessonTaskCount(seeds) >= lessonBudget) {
      break;
    }
    if (usedItemIds.has(item.id)) {
      continue;
    }

    const template = firstActiveTemplate(input.questionTemplatesByItemId.get(item.id));

    if (template) {
      seeds.push({ segment: "lesson", itemId: item.id, template });
      usedItemIds.add(item.id);
    }
  }

  const focusIds = [...new Set(seeds.map((seed) => seed.itemId))];

  for (const itemId of focusIds) {
    if (seeds.length >= questionBudget) {
      break;
    }

    const existingTypes = new Set(
      seeds.filter((seed) => seed.itemId === itemId).map((seed) => seed.template.questionType)
    );
    const template = firstActiveTemplate(input.questionTemplatesByItemId.get(itemId), existingTypes);

    if (template) {
      seeds.push({ segment: "reinforcement", itemId, template });
    }
  }

  return withSummary(input, seeds.slice(0, questionBudget));
}

function withSummary(input: PlanDailySessionInput, seeds: TaskSeed[]): SessionTaskRecord[] {
  const tasks = seeds.map((seed, index): SessionTaskRecord => {
    const orderIndex = index + 1;

    return {
      id: `${input.sessionId}-task-${orderIndex}`,
      sessionId: input.sessionId,
      userId: input.userId,
      orderIndex,
      segment: seed.segment,
      status: "pending",
      knowledgeItemId: seed.itemId,
      questionTemplateId: seed.template.id,
      questionType: seed.template.questionType,
      prompt: seed.template.prompt,
      answer: seed.template.answer,
      sourceTaskId: null,
      availableAtOrder: null,
      result: null,
      completedAt: null,
    };
  });
  const summaryOrder = tasks.length + 1;

  return [
    ...tasks,
    {
      id: `${input.sessionId}-task-${summaryOrder}`,
      sessionId: input.sessionId,
      userId: input.userId,
      orderIndex: summaryOrder,
      segment: "summary",
      status: "pending",
      knowledgeItemId: null,
      questionTemplateId: null,
      questionType: null,
      prompt: null,
      answer: null,
      sourceTaskId: null,
      availableAtOrder: null,
      result: null,
      completedAt: null,
    },
  ];
}

function questionBudgetFor(targetMinutes: DailyGoalMinutes): number {
  if (targetMinutes === 10) {
    return 6;
  }
  if (targetMinutes === 20) {
    return 14;
  }
  return 10;
}

function lessonBudgetFor(targetMinutes: DailyGoalMinutes): number {
  if (targetMinutes === 10) {
    return 2;
  }
  if (targetMinutes === 20) {
    return 7;
  }
  return 5;
}

function confirmationBudgetFor(targetMinutes: DailyGoalMinutes): number {
  if (targetMinutes === 10) return 1;
  if (targetMinutes === 20) return 3;
  return 2;
}

function lessonTaskCount(seeds: TaskSeed[]): number {
  return seeds.filter((seed) => seed.segment === "lesson").length;
}

function uniqueKnownIds(ids: string[], activeItemIds: Set<string>): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const id of ids) {
    if (!activeItemIds.has(id) || seen.has(id)) {
      continue;
    }
    seen.add(id);
    result.push(id);
  }

  return result;
}

function firstActiveTemplate(
  templates: QuestionTemplateRecord[] | undefined,
  excludedTypes: Set<QuestionTemplateRecord["questionType"]> = new Set()
): QuestionTemplateRecord | undefined {
  return templates
    ?.filter((template) => template.active && !excludedTypes.has(template.questionType))
    .sort((left, right) => left.difficulty - right.difficulty || left.id.localeCompare(right.id))[0];
}
