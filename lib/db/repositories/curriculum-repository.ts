import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  CurriculumCourseCode,
  CurriculumConfusionDefinition,
  CurriculumExplanationDefinition,
  LessonItemRole,
} from "@/lib/curriculum/types";
import type {
  KnowledgeItemRecord,
  SkillDimension,
} from "@/lib/learning/core-types";
import { mapKnowledgeItemRow } from "@/lib/db/repositories/content-repository";

export interface CurriculumTopicSummary {
  id: string;
  courseCode: CurriculumCourseCode;
  courseTitle: string;
  courseOrderIndex: number;
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  lessonCount: number;
  itemCount: number;
}

export interface CurriculumTopicProgress extends CurriculumTopicSummary {
  startedItemCount: number;
  completedItemCount: number;
}

export interface CurriculumLessonDetail {
  id: string;
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  estimatedMinutes: number;
  items: Array<{
    role: LessonItemRole;
    orderIndex: number;
    knowledgeItem: KnowledgeItemRecord;
    explanation: CurriculumExplanationDefinition | null;
    confusionLinks: CurriculumConfusionDefinition[];
  }>;
}

export interface CurriculumTopicDetail extends CurriculumTopicSummary {
  masteryWeights: Record<SkillDimension, number>;
  lessons: CurriculumLessonDetail[];
}

export function mapCurriculumTopicSummaryRow(row: unknown): CurriculumTopicSummary {
  const value = row as Record<string, unknown>;
  return {
    id: String(value.id),
    courseCode: String(value.courseCode) as CurriculumTopicSummary["courseCode"],
    courseTitle: String(value.courseTitle),
    courseOrderIndex: Number(value.courseOrderIndex),
    code: String(value.code),
    title: String(value.title),
    description: String(value.description),
    orderIndex: Number(value.orderIndex),
    lessonCount: Number(value.lessonCount),
    itemCount: Number(value.itemCount),
  };
}

export function mapCurriculumTopicProgressRow(row: unknown): CurriculumTopicProgress {
  return {
    ...mapCurriculumTopicSummaryRow(row),
    startedItemCount: Number((row as Record<string, unknown>).startedItemCount),
    completedItemCount: Number((row as Record<string, unknown>).completedItemCount),
  };
}

export async function listCurriculumTopicProgress(
  connection: PoolConnection,
  userId: string,
): Promise<CurriculumTopicProgress[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT t.id, c.code AS courseCode, c.title AS courseTitle,
            CASE c.code
              WHEN 'n5' THEN 1 WHEN 'n4' THEN 2 WHEN 'n3' THEN 3
              WHEN 'n2' THEN 4 WHEN 'n1' THEN 5 ELSE 99
            END AS courseOrderIndex,
            t.code, t.title, t.description, t.orderIndex,
            COUNT(DISTINCT lu.id) AS lessonCount,
            COUNT(DISTINCT ki.id) AS itemCount,
            COUNT(DISTINCT CASE WHEN ms.knowledgeItemId IS NOT NULL THEN ki.id END) AS startedItemCount,
            COUNT(DISTINCT CASE WHEN ms.level IN ('proficient', 'mastered') THEN ki.id END) AS completedItemCount
     FROM topics t
     JOIN courses c ON c.id = t.courseId AND c.active = 1
     LEFT JOIN lesson_units lu ON lu.topicId = t.id AND lu.active = 1
     LEFT JOIN lesson_unit_items li ON li.lessonUnitId = lu.id
     LEFT JOIN knowledge_items ki ON ki.id = li.knowledgeItemId AND ki.active = 1
     LEFT JOIN mastery_states ms ON ms.userId = ? AND ms.knowledgeItemId = ki.id
     WHERE c.code IN ('n5', 'n4', 'n3', 'n2', 'n1')
       AND t.id <> 'topic-kana-foundation'
       AND t.active = 1
     GROUP BY t.id, c.code, c.title, t.code, t.title, t.description, t.orderIndex
     ORDER BY courseOrderIndex ASC, t.orderIndex ASC`,
    [userId],
  );
  return rows.map(mapCurriculumTopicProgressRow);
}

export async function listCurriculumTopics(
  connection: PoolConnection,
): Promise<CurriculumTopicSummary[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT t.id, c.code AS courseCode, c.title AS courseTitle,
            CASE c.code
              WHEN 'n5' THEN 1 WHEN 'n4' THEN 2 WHEN 'n3' THEN 3
              WHEN 'n2' THEN 4 WHEN 'n1' THEN 5 ELSE 99
            END AS courseOrderIndex,
            t.code, t.title, t.description, t.orderIndex,
            COUNT(DISTINCT lu.id) AS lessonCount,
            COUNT(DISTINCT li.knowledgeItemId) AS itemCount
     FROM topics t
     JOIN courses c ON c.id = t.courseId AND c.active = 1
     LEFT JOIN lesson_units lu ON lu.topicId = t.id AND lu.active = 1
     LEFT JOIN lesson_unit_items li ON li.lessonUnitId = lu.id
     WHERE c.code IN ('n5', 'n4', 'n3', 'n2', 'n1')
       AND t.id <> 'topic-kana-foundation'
       AND t.active = 1
     GROUP BY t.id, c.code, c.title, t.code, t.title, t.description, t.orderIndex
     ORDER BY courseOrderIndex ASC, t.orderIndex ASC`,
  );
  return rows.map(mapCurriculumTopicSummaryRow);
}

export async function getCurriculumTopicDetail(
  connection: PoolConnection,
  topicCode: string,
): Promise<CurriculumTopicDetail | undefined> {
  const [topicRows] = await connection.execute<RowDataPacket[]>(
    `SELECT t.id, c.code AS courseCode, c.title AS courseTitle,
            CASE c.code
              WHEN 'n5' THEN 1 WHEN 'n4' THEN 2 WHEN 'n3' THEN 3
              WHEN 'n2' THEN 4 WHEN 'n1' THEN 5 ELSE 99
            END AS courseOrderIndex,
            t.code, t.title, t.description, t.orderIndex, t.masteryWeightsJson,
            COUNT(DISTINCT lu.id) AS lessonCount,
            COUNT(DISTINCT li.knowledgeItemId) AS itemCount
     FROM topics t
     JOIN courses c ON c.id = t.courseId AND c.active = 1
     LEFT JOIN lesson_units lu ON lu.topicId = t.id AND lu.active = 1
     LEFT JOIN lesson_unit_items li ON li.lessonUnitId = lu.id
     WHERE t.code = ? AND t.active = 1
     GROUP BY t.id, c.code, c.title, t.code, t.title, t.description, t.orderIndex, t.masteryWeightsJson
     LIMIT 1`,
    [topicCode],
  );
  const topicRow = topicRows[0];
  if (!topicRow) return undefined;

  const [lessonRows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, code, title, description, orderIndex, estimatedMinutes
     FROM lesson_units
     WHERE topicId = ? AND active = 1
     ORDER BY orderIndex ASC`,
    [topicRow.id],
  );
  const lessons: CurriculumLessonDetail[] = [];

  for (const lessonRow of lessonRows) {
    const [itemRows] = await connection.execute<RowDataPacket[]>(
      `SELECT li.role, li.orderIndex,
              ki.id, ki.topicId, ki.kind, ki.slug, ki.title, ki.contentJson,
              ki.difficulty, ki.primarySkill, ki.active,
              e.id AS explanationId, e.title AS explanationTitle,
              e.summary, e.detail, e.examplesJson
       FROM lesson_unit_items li
       JOIN knowledge_items ki ON ki.id = li.knowledgeItemId
       LEFT JOIN explanations e ON e.knowledgeItemId = ki.id
       WHERE li.lessonUnitId = ?
       ORDER BY li.orderIndex ASC`,
      [lessonRow.id],
    );
    const items = [];

    for (const row of itemRows) {
      const [linkRows] = await connection.execute<RowDataPacket[]>(
        `SELECT id, sourceKnowledgeItemId, targetKnowledgeItemId, reason, contrast
         FROM confusion_links
         WHERE sourceKnowledgeItemId = ? OR targetKnowledgeItemId = ?
         ORDER BY id ASC`,
        [row.id, row.id],
      );
      items.push({
        role: row.role as LessonItemRole,
        orderIndex: Number(row.orderIndex),
        knowledgeItem: mapKnowledgeItemRow(row),
        explanation:
          row.explanationId == null
            ? null
            : {
                id: String(row.explanationId),
                knowledgeItemId: String(row.id),
                title: String(row.explanationTitle),
                summary: String(row.summary),
                detail: String(row.detail),
                examples: parseJsonArray(row.examplesJson),
              },
        confusionLinks: linkRows.map((link) => ({
          id: String(link.id),
          sourceKnowledgeItemId: String(link.sourceKnowledgeItemId),
          targetKnowledgeItemId: String(link.targetKnowledgeItemId),
          reason: String(link.reason),
          contrast: String(link.contrast),
        })),
      });
    }

    lessons.push({
      id: String(lessonRow.id),
      code: String(lessonRow.code),
      title: String(lessonRow.title),
      description: String(lessonRow.description),
      orderIndex: Number(lessonRow.orderIndex),
      estimatedMinutes: Number(lessonRow.estimatedMinutes),
      items,
    });
  }

  return {
    ...mapCurriculumTopicSummaryRow(topicRow),
    masteryWeights: parseJsonObject(topicRow.masteryWeightsJson) as Record<
      SkillDimension,
      number
    >,
    lessons,
  };
}

export async function getNextCurriculumLesson(
  connection: PoolConnection,
  userId: string,
  allowedTopicIds: string[],
): Promise<
  { lessonId: string; topicId: string; knowledgeItemIds: string[] } | undefined
> {
  if (allowedTopicIds.length === 0) return undefined;
  const placeholders = allowedTopicIds.map(() => "?").join(", ");
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT lu.id AS lessonId, lu.topicId, li.knowledgeItemId
     FROM lesson_units lu
     JOIN topics t ON t.id = lu.topicId AND t.active = 1
     JOIN lesson_unit_items li ON li.lessonUnitId = lu.id
     JOIN knowledge_items ki ON ki.id = li.knowledgeItemId AND ki.active = 1
     LEFT JOIN mastery_states ms
       ON ms.userId = ? AND ms.knowledgeItemId = ki.id
     WHERE lu.active = 1
       AND t.id IN (${placeholders})
       AND EXISTS (
         SELECT 1
         FROM lesson_unit_items pending_li
         JOIN knowledge_items pending_ki
           ON pending_ki.id = pending_li.knowledgeItemId AND pending_ki.active = 1
         LEFT JOIN mastery_states pending_ms
           ON pending_ms.userId = ? AND pending_ms.knowledgeItemId = pending_ki.id
         WHERE pending_li.lessonUnitId = lu.id
           AND pending_ms.knowledgeItemId IS NULL
       )
     ORDER BY lu.orderIndex ASC, li.orderIndex ASC`,
    [userId, ...allowedTopicIds, userId],
  );
  const first = rows[0];
  if (!first) return undefined;

  return {
    lessonId: String(first.lessonId),
    topicId: String(first.topicId),
    knowledgeItemIds: rows
      .filter((row) => row.lessonId === first.lessonId)
      .map((row) => String(row.knowledgeItemId)),
  };
}

export async function listConfirmationSampleItemIds(
  connection: PoolConnection,
  userId: string,
  topicIds: string[],
  limit: number,
): Promise<string[]> {
  if (topicIds.length === 0 || limit <= 0) return [];
  const placeholders = topicIds.map(() => "?").join(", ");
  const safeLimit = Math.min(50, Math.max(1, Math.trunc(limit)));
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT ki.id
     FROM knowledge_items ki
     LEFT JOIN mastery_states ms
       ON ms.userId = ? AND ms.knowledgeItemId = ki.id
     LEFT JOIN memory_states mem
       ON mem.userId = ? AND mem.knowledgeItemId = ki.id
     WHERE ki.active = 1
       AND ki.topicId IN (${placeholders})
       AND ms.knowledgeItemId IS NULL
       AND mem.knowledgeItemId IS NULL
     ORDER BY ki.topicId, ki.difficulty, ki.id
     LIMIT ${safeLimit}`,
    [userId, userId, ...topicIds],
  );
  return rows.map((row) => String(row.id));
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") return JSON.parse(value) as Record<string, unknown>;
  return value as Record<string, unknown>;
}

function parseJsonArray(
  value: unknown,
): CurriculumExplanationDefinition["examples"] {
  if (typeof value === "string") {
    return JSON.parse(value) as CurriculumExplanationDefinition["examples"];
  }
  return value as CurriculumExplanationDefinition["examples"];
}
