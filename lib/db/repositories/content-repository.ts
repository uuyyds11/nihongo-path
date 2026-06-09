import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  KnowledgeItemRecord,
  QuestionTemplateRecord,
} from "@/lib/learning/core-types";

function parseJsonRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    return JSON.parse(value) as Record<string, unknown>;
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error("Expected JSON object from repository row.");
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function toNumber(value: unknown): number {
  return Number(value);
}

export function mapKnowledgeItemRow(row: unknown): KnowledgeItemRecord {
  const item = row as Record<string, unknown>;
  return {
    id: String(item.id),
    topicId: String(item.topicId),
    kind: item.kind as KnowledgeItemRecord["kind"],
    slug: String(item.slug),
    title: String(item.title),
    content: parseJsonRecord(item.contentJson),
    difficulty: toNumber(item.difficulty),
    primarySkill: item.primarySkill as KnowledgeItemRecord["primarySkill"],
    active: toBoolean(item.active),
  };
}

export function mapQuestionTemplateRow(row: unknown): QuestionTemplateRecord {
  const template = row as Record<string, unknown>;
  return {
    id: String(template.id),
    primaryKnowledgeItemId: String(template.primaryKnowledgeItemId),
    questionType: template.questionType as QuestionTemplateRecord["questionType"],
    prompt: parseJsonRecord(template.promptJson),
    answer: parseJsonRecord(template.answerJson),
    explanationId:
      template.explanationId === null || template.explanationId === undefined
        ? null
        : String(template.explanationId),
    difficulty: toNumber(template.difficulty),
    active: toBoolean(template.active),
  };
}

export async function getKnowledgeItem(
  connection: PoolConnection,
  knowledgeItemId: string
): Promise<KnowledgeItemRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, topicId, kind, slug, title, contentJson, difficulty, primarySkill, active
     FROM knowledge_items
     WHERE id = ?
     LIMIT 1`,
    [knowledgeItemId]
  );

  return rows[0] === undefined ? undefined : mapKnowledgeItemRow(rows[0]);
}

export async function getQuestionTemplate(
  connection: PoolConnection,
  questionTemplateId: string
): Promise<QuestionTemplateRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, primaryKnowledgeItemId, questionType, promptJson, answerJson,
            explanationId, difficulty, active
     FROM question_templates
     WHERE id = ?
     LIMIT 1`,
    [questionTemplateId]
  );

  return rows[0] === undefined ? undefined : mapQuestionTemplateRow(rows[0]);
}

export async function listQuestionTemplatesForItem(
  connection: PoolConnection,
  knowledgeItemId: string
): Promise<QuestionTemplateRecord[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, primaryKnowledgeItemId, questionType, promptJson, answerJson,
            explanationId, difficulty, active
     FROM question_templates
     WHERE primaryKnowledgeItemId = ?
     ORDER BY difficulty ASC, id ASC`,
    [knowledgeItemId]
  );

  return rows.map(mapQuestionTemplateRow);
}
