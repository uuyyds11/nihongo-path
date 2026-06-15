import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  KnowledgeItemRecord,
  QuestionTemplateRecord,
} from "@/lib/learning/core-types";
import type {
  PlacementQuestion,
  PlacementSkill,
} from "@/lib/placement/types";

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

export async function listPlacementQuestions(
  connection: PoolConnection,
): Promise<PlacementQuestion[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT qt.id AS questionTemplateId, qt.primaryKnowledgeItemId AS knowledgeItemId,
            qt.promptJson, qt.answerJson, qt.difficulty,
            ki.kind, ki.primarySkill, ki.contentJson, c.code AS courseCode
     FROM question_templates qt
     JOIN knowledge_items ki
       ON ki.id = qt.primaryKnowledgeItemId AND ki.active = 1
     JOIN topics t ON t.id = ki.topicId AND t.active = 1
     JOIN courses c ON c.id = t.courseId AND c.active = 1
     WHERE qt.active = 1
       AND qt.questionType IN
         ('multiple_choice', 'typed_recall', 'grammar_gap', 'kanji_reading')
     ORDER BY c.code DESC, ki.primarySkill, qt.difficulty, qt.id`,
  );

  return rows.flatMap((row): PlacementQuestion[] => {
    const content = parseJsonRecord(row.contentJson);
    const skill = placementSkillFor(row, content);
    if (!skill) return [];

    return [
      {
        questionTemplateId: String(row.questionTemplateId),
        knowledgeItemId: String(row.knowledgeItemId),
        level: row.kind === "kana" ? "kana" : String(row.courseCode) as PlacementQuestion["level"],
        skill,
        difficulty: Number(row.difficulty),
        prompt: parseJsonRecord(row.promptJson),
        answer: parseJsonRecord(row.answerJson),
      },
    ];
  });
}

function placementSkillFor(
  row: RowDataPacket,
  content: Record<string, unknown>,
): PlacementSkill | null {
  if (row.kind === "kana") return "kana";
  if (content.contentType === "reading") return "reading";
  if (
    row.primarySkill === "vocabulary" ||
    row.primarySkill === "kanji" ||
    row.primarySkill === "grammar"
  ) {
    return row.primarySkill;
  }
  return null;
}
