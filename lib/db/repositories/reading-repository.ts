import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  ReadingDictionaryEntry,
  ReadingDocumentRecord,
  ReadingDocumentSummary,
  SavedReadingItemRecord,
} from "@/lib/reading/types";
import type { KnowledgeItemRecord, QuestionTemplateRecord } from "@/lib/learning/core-types";

function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : new Date(String(value)).toISOString();
}

export function mapReadingDocumentRow(row: unknown): ReadingDocumentRecord {
  const value = row as Record<string, unknown>;
  return {
    id: String(value.id),
    userId: String(value.userId),
    title: String(value.title),
    body: String(value.body),
    level: value.level as ReadingDocumentRecord["level"],
    sourceUrl: value.sourceUrl == null ? null : String(value.sourceUrl),
    createdAt: iso(value.createdAt),
    updatedAt: iso(value.updatedAt),
  };
}

export function mapSavedReadingItemRow(row: unknown): SavedReadingItemRecord {
  const value = row as Record<string, unknown>;
  return {
    id: String(value.id),
    userId: String(value.userId),
    documentId: String(value.documentId),
    itemType: value.itemType as SavedReadingItemRecord["itemType"],
    surface: String(value.surface),
    reading: value.reading == null ? null : String(value.reading),
    meaning: String(value.meaning),
    contextSentence: String(value.contextSentence),
    knowledgeItemId: String(value.knowledgeItemId),
    masteryLevel: value.masteryLevel == null ? null : String(value.masteryLevel),
    dueAt: value.dueAt == null ? null : iso(value.dueAt),
    createdAt: iso(value.createdAt),
  };
}

export async function listReadingDocuments(
  connection: PoolConnection,
  userId: string,
): Promise<ReadingDocumentSummary[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT d.id, d.title, d.level, d.body, d.updatedAt, COUNT(s.id) AS savedItemCount
     FROM reading_documents d
     LEFT JOIN reader_saved_items s ON s.documentId = d.id AND s.userId = d.userId
     WHERE d.userId = ?
     GROUP BY d.id, d.title, d.level, d.body, d.updatedAt
     ORDER BY d.updatedAt DESC`,
    [userId],
  );
  return rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    level: row.level as ReadingDocumentSummary["level"],
    preview: String(row.body).replace(/\s+/g, " ").slice(0, 90),
    savedItemCount: Number(row.savedItemCount),
    updatedAt: iso(row.updatedAt),
  }));
}

export async function getReadingDocument(
  connection: PoolConnection,
  userId: string,
  id: string,
): Promise<ReadingDocumentRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT id, userId, title, body, level, sourceUrl, createdAt, updatedAt
     FROM reading_documents WHERE id = ? AND userId = ? LIMIT 1`,
    [id, userId],
  );
  return rows[0] ? mapReadingDocumentRow(rows[0]) : undefined;
}

export async function insertReadingDocument(
  connection: PoolConnection,
  document: ReadingDocumentRecord,
): Promise<void> {
  await connection.execute(
    `INSERT INTO reading_documents
      (id, userId, title, body, level, sourceUrl, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      document.id,
      document.userId,
      document.title,
      document.body,
      document.level,
      document.sourceUrl,
      new Date(document.createdAt),
      new Date(document.updatedAt),
    ],
  );
}

export async function deleteReadingDocument(
  connection: PoolConnection,
  userId: string,
  id: string,
): Promise<string[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT knowledgeItemId FROM reader_saved_items WHERE userId = ? AND documentId = ?",
    [userId, id],
  );
  const itemIds = rows.map((row) => String(row.knowledgeItemId));
  for (const itemId of itemIds) {
    await deactivatePersonalKnowledgeItem(connection, itemId);
  }
  await connection.execute(
    "DELETE FROM reader_saved_items WHERE userId = ? AND documentId = ?",
    [userId, id],
  );
  await connection.execute(
    "DELETE FROM reading_documents WHERE userId = ? AND id = ?",
    [userId, id],
  );
  return itemIds;
}

export async function listReadingDictionary(
  connection: PoolConnection,
): Promise<ReadingDictionaryEntry[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT ki.id AS knowledgeItemId, ki.title, ki.contentJson, c.code AS courseCode
     FROM knowledge_items ki
     JOIN topics t ON t.id = ki.topicId
     JOIN courses c ON c.id = t.courseId
     WHERE ki.active = 1
       AND ki.kind IN ('vocabulary', 'kanji', 'grammar')
       AND c.code IN ('n5', 'n4', 'n3', 'n2', 'n1')
     ORDER BY c.code ASC, ki.difficulty ASC, ki.id ASC`,
  );
  return rows.flatMap((row) => {
    const content =
      typeof row.contentJson === "string"
        ? JSON.parse(row.contentJson) as Record<string, unknown>
        : row.contentJson as Record<string, unknown>;
    const meaning = typeof content.meaning === "string" ? content.meaning.trim() : "";
    if (!meaning) return [];
    return [{
      knowledgeItemId: String(row.knowledgeItemId),
      surface: String(row.title),
      reading: typeof content.reading === "string" ? content.reading : null,
      meaning,
      courseCode: String(row.courseCode).toUpperCase(),
    }];
  });
}

export async function listSavedReadingItems(
  connection: PoolConnection,
  userId: string,
  documentId?: string,
): Promise<SavedReadingItemRecord[]> {
  const params: unknown[] = [userId];
  const documentFilter = documentId ? "AND s.documentId = ?" : "";
  if (documentId) params.push(documentId);
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT s.id, s.userId, s.documentId, s.itemType, s.surface, s.reading,
            s.meaning, s.contextSentence, s.knowledgeItemId, s.createdAt,
            ms.level AS masteryLevel, mem.dueAt
     FROM reader_saved_items s
     LEFT JOIN mastery_states ms
       ON ms.userId = s.userId AND ms.knowledgeItemId = s.knowledgeItemId
     LEFT JOIN memory_states mem
       ON mem.userId = s.userId AND mem.knowledgeItemId = s.knowledgeItemId
     WHERE s.userId = ? ${documentFilter}
     ORDER BY s.createdAt DESC`,
    params,
  );
  return rows.map(mapSavedReadingItemRow);
}

export async function findSavedReadingItem(
  connection: PoolConnection,
  userId: string,
  documentId: string,
  itemType: SavedReadingItemRecord["itemType"],
  surface: string,
): Promise<SavedReadingItemRecord | undefined> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT s.id, s.userId, s.documentId, s.itemType, s.surface, s.reading,
            s.meaning, s.contextSentence, s.knowledgeItemId, s.createdAt,
            NULL AS masteryLevel, NULL AS dueAt
     FROM reader_saved_items s
     WHERE s.userId = ? AND s.documentId = ? AND s.itemType = ? AND s.surface = ?
     LIMIT 1`,
    [userId, documentId, itemType, surface],
  );
  return rows[0] ? mapSavedReadingItemRow(rows[0]) : undefined;
}

export async function insertPersonalKnowledgeItem(
  connection: PoolConnection,
  item: KnowledgeItemRecord,
  template: QuestionTemplateRecord,
  saved: SavedReadingItemRecord,
): Promise<void> {
  await connection.execute(
    `INSERT INTO knowledge_items
      (id, topicId, kind, slug, title, contentJson, difficulty, primarySkill, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      item.id,
      item.topicId,
      item.kind,
      item.slug,
      item.title,
      JSON.stringify(item.content),
      item.difficulty,
      item.primarySkill,
    ],
  );
  await connection.execute(
    `INSERT INTO question_templates
      (id, primaryKnowledgeItemId, questionType, promptJson, answerJson,
       explanationId, difficulty, active)
     VALUES (?, ?, ?, ?, ?, NULL, ?, 1)`,
    [
      template.id,
      template.primaryKnowledgeItemId,
      template.questionType,
      JSON.stringify(template.prompt),
      JSON.stringify(template.answer),
      template.difficulty,
    ],
  );
  await connection.execute(
    `INSERT INTO reader_saved_items
      (id, userId, documentId, itemType, surface, surfaceHash, reading, meaning,
       contextSentence, knowledgeItemId, createdAt)
     VALUES (?, ?, ?, ?, ?, SHA2(?, 256), ?, ?, ?, ?, ?)`,
    [
      saved.id,
      saved.userId,
      saved.documentId,
      saved.itemType,
      saved.surface,
      saved.surface,
      saved.reading,
      saved.meaning,
      saved.contextSentence,
      saved.knowledgeItemId,
      new Date(saved.createdAt),
    ],
  );
}

export async function deleteSavedReadingItem(
  connection: PoolConnection,
  userId: string,
  id: string,
): Promise<boolean> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT knowledgeItemId FROM reader_saved_items WHERE id = ? AND userId = ? LIMIT 1",
    [id, userId],
  );
  if (!rows[0]) return false;
  await deactivatePersonalKnowledgeItem(connection, String(rows[0].knowledgeItemId));
  await connection.execute(
    "DELETE FROM reader_saved_items WHERE id = ? AND userId = ?",
    [id, userId],
  );
  return true;
}

async function deactivatePersonalKnowledgeItem(
  connection: PoolConnection,
  knowledgeItemId: string,
): Promise<void> {
  await connection.execute(
    "UPDATE question_templates SET active = 0 WHERE primaryKnowledgeItemId = ?",
    [knowledgeItemId],
  );
  await connection.execute(
    "UPDATE knowledge_items SET active = 0 WHERE id = ?",
    [knowledgeItemId],
  );
}
