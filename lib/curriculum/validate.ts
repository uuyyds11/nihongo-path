import type { CurriculumTopicDefinition } from "@/lib/curriculum/types";

export type CurriculumValidationCode =
  | "duplicate_id"
  | "broken_reference"
  | "missing_answer"
  | "missing_explanation"
  | "insufficient_question_types"
  | "duplicate_question_type"
  | "empty_lesson"
  | "invalid_order"
  | "missing_grammar_metadata"
  | "missing_audio_metadata"
  | "missing_reading_metadata"
  | "missing_listening_metadata";

export interface CurriculumValidationIssue {
  code: CurriculumValidationCode;
  id: string;
  message: string;
}

export function validateCurriculum(
  topics: CurriculumTopicDefinition[],
): CurriculumValidationIssue[] {
  const issues: CurriculumValidationIssue[] = [];
  const itemIds = new Set(topics.flatMap((topic) => topic.knowledgeItems.map((item) => item.id)));
  const explanationIds = new Set(
    topics.flatMap((topic) => topic.explanations.map((explanation) => explanation.id)),
  );

  collectDuplicateIds(topics, issues);

  for (const definition of topics) {
    validateTopic(definition, itemIds, explanationIds, issues);
  }

  return issues.sort(
    (left, right) =>
      left.code.localeCompare(right.code) ||
      left.id.localeCompare(right.id) ||
      left.message.localeCompare(right.message),
  );
}

export function assertValidCurriculum(topics: CurriculumTopicDefinition[]): void {
  const issues = validateCurriculum(topics);

  if (issues.length > 0) {
    throw new Error(
      `Invalid curriculum:\n${issues
        .map((issue) => `${issue.code} [${issue.id}]: ${issue.message}`)
        .join("\n")}`,
    );
  }
}

function validateTopic(
  definition: CurriculumTopicDefinition,
  itemIds: Set<string>,
  explanationIds: Set<string>,
  issues: CurriculumValidationIssue[],
) {
  const topicItemIds = new Set(definition.knowledgeItems.map((item) => item.id));
  const explanationsByItem = new Map(
    definition.explanations.map((explanation) => [explanation.knowledgeItemId, explanation]),
  );
  const templatesByItem = new Map<string, typeof definition.questionTemplates>();
  const advancedCourse = ["course-n3", "course-n2", "course-n1"].includes(
    definition.topic.courseId,
  );

  validateContiguousOrder(
    definition.lessons.map((lesson) => lesson.orderIndex),
    definition.topic.id,
    "lesson",
    issues,
  );

  for (const lesson of definition.lessons) {
    if (lesson.topicId !== definition.topic.id) {
      addIssue(issues, "broken_reference", lesson.id, "Lesson topicId does not match its topic.");
    }
    if (lesson.items.length === 0) {
      addIssue(issues, "empty_lesson", lesson.id, "Lesson must contain at least one item.");
    }
    validateContiguousOrder(
      lesson.items.map((item) => item.orderIndex),
      lesson.id,
      "lesson item",
      issues,
    );

    for (const item of lesson.items) {
      if (!topicItemIds.has(item.knowledgeItemId)) {
        addIssue(
          issues,
          "broken_reference",
          item.knowledgeItemId,
          `Lesson ${lesson.id} references an item outside its topic.`,
        );
      }
    }
  }

  for (const item of definition.knowledgeItems) {
    if (item.topicId !== definition.topic.id) {
      addIssue(issues, "broken_reference", item.id, "Knowledge item topicId is invalid.");
    }
    const explanation = explanationsByItem.get(item.id);
    if (!explanation || explanation.examples.length === 0) {
      addIssue(
        issues,
        "missing_explanation",
        item.id,
        "Knowledge item requires an explanation with at least one example.",
      );
    }
    if (
      (definition.topic.courseId === "course-n4" || advancedCourse) &&
      item.kind === "grammar" &&
      (!item.content.pattern ||
        !item.content.connection ||
        !item.content.commonMistake ||
        (advancedCourse && !item.content.discourseRole))
    ) {
      addIssue(
        issues,
        "missing_grammar_metadata",
        item.id,
        advancedCourse
          ? "N3-N1 grammar requires pattern, connection, commonMistake, and discourseRole."
          : "N4 grammar requires pattern, connection, and commonMistake.",
      );
    }
    if (
      definition.topic.courseId === "course-n4" &&
      (item.kind === "listening" || item.kind === "speaking") &&
      (!item.content.reading || !item.content.example)
    ) {
      addIssue(
        issues,
        "missing_audio_metadata",
        item.id,
        "N4 audio content requires reading and example text.",
      );
    }
    if (
      advancedCourse &&
      item.content.contentType === "reading" &&
      (!item.content.passage || !item.content.summary || !item.content.focus)
    ) {
      addIssue(
        issues,
        "missing_reading_metadata",
        item.id,
        "N3-N1 reading requires passage, summary, and focus.",
      );
    }
    if (
      advancedCourse &&
      item.kind === "listening" &&
      (!item.content.transcript || !item.content.summary || !item.content.focus)
    ) {
      addIssue(
        issues,
        "missing_listening_metadata",
        item.id,
        "N3-N1 listening requires transcript, summary, and focus.",
      );
    }
  }

  for (const template of definition.questionTemplates) {
    if (!topicItemIds.has(template.primaryKnowledgeItemId)) {
      addIssue(
        issues,
        "broken_reference",
        template.id,
        `Question references missing item ${template.primaryKnowledgeItemId}.`,
      );
    }
    if (
      template.explanationId !== null &&
      !explanationIds.has(template.explanationId)
    ) {
      addIssue(
        issues,
        "broken_reference",
        template.id,
        `Question references missing explanation ${template.explanationId}.`,
      );
    }
    if (!Array.isArray(template.answer.accepted) || template.answer.accepted.length === 0) {
      addIssue(
        issues,
        "missing_answer",
        template.id,
        "Question requires at least one accepted answer.",
      );
    }

    const templates = templatesByItem.get(template.primaryKnowledgeItemId) ?? [];
    templates.push(template);
    templatesByItem.set(template.primaryKnowledgeItemId, templates);
  }

  for (const item of definition.knowledgeItems) {
    const activeTemplates = (templatesByItem.get(item.id) ?? []).filter(
      (template) => template.active,
    );
    const types = activeTemplates.map((template) => template.questionType);
    const distinctTypes = new Set(types);

    if (distinctTypes.size < 2) {
      addIssue(
        issues,
        "insufficient_question_types",
        item.id,
        "Knowledge item requires at least two distinct active question types.",
      );
    }
    if (distinctTypes.size !== types.length) {
      addIssue(
        issues,
        "duplicate_question_type",
        item.id,
        "Knowledge item has duplicate active question types.",
      );
    }
  }

  for (const explanation of definition.explanations) {
    if (!topicItemIds.has(explanation.knowledgeItemId)) {
      addIssue(
        issues,
        "broken_reference",
        explanation.id,
        `Explanation references missing item ${explanation.knowledgeItemId}.`,
      );
    }
  }

  for (const link of definition.confusionLinks) {
    if (!itemIds.has(link.sourceKnowledgeItemId)) {
      addIssue(
        issues,
        "broken_reference",
        link.id,
        `Confusion source ${link.sourceKnowledgeItemId} does not exist.`,
      );
    }
    if (!itemIds.has(link.targetKnowledgeItemId)) {
      addIssue(
        issues,
        "broken_reference",
        link.id,
        `Confusion target ${link.targetKnowledgeItemId} does not exist.`,
      );
    }
  }
}

function collectDuplicateIds(
  topics: CurriculumTopicDefinition[],
  issues: CurriculumValidationIssue[],
) {
  const ids: string[] = [];

  for (const definition of topics) {
    ids.push(definition.topic.id);
    ids.push(...definition.lessons.map((lesson) => lesson.id));
    ids.push(...definition.knowledgeItems.map((item) => item.id));
    ids.push(...definition.questionTemplates.map((template) => template.id));
    ids.push(...definition.explanations.map((explanation) => explanation.id));
    ids.push(...definition.confusionLinks.map((link) => link.id));
  }

  const seen = new Set<string>();
  const reported = new Set<string>();

  for (const id of ids) {
    if (seen.has(id) && !reported.has(id)) {
      addIssue(issues, "duplicate_id", id, "Identifier must be globally unique.");
      reported.add(id);
    }
    seen.add(id);
  }
}

function validateContiguousOrder(
  values: number[],
  id: string,
  label: string,
  issues: CurriculumValidationIssue[],
) {
  const expected = values.map((_, index) => index + 1);
  const sorted = [...values].sort((left, right) => left - right);

  if (sorted.some((value, index) => value !== expected[index])) {
    addIssue(
      issues,
      "invalid_order",
      id,
      `${label} order indexes must be contiguous and start at 1.`,
    );
  }
}

function addIssue(
  issues: CurriculumValidationIssue[],
  code: CurriculumValidationCode,
  id: string,
  message: string,
) {
  issues.push({ code, id, message });
}
