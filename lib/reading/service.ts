import { randomUUID } from "crypto";
import { getDb } from "@/lib/db/pool";
import { withTransaction } from "@/lib/db/transaction";
import {
  deleteReadingDocument,
  deleteSavedReadingItem,
  findSavedReadingItem,
  getReadingDocument,
  insertPersonalKnowledgeItem,
  insertReadingDocument,
  listReadingDictionary,
  listReadingDocuments,
  listSavedReadingItems,
} from "@/lib/db/repositories/reading-repository";
import { analyzeReadingText } from "@/lib/reading/analyzer";
import type {
  ReadingDocumentRecord,
  ReadingLevel,
  ReadingWorkspaceData,
  SavedReadingItemRecord,
  SavedReadingItemType,
} from "@/lib/reading/types";
import type { KnowledgeItemRecord, QuestionTemplateRecord } from "@/lib/learning/core-types";

const levels = new Set<ReadingLevel>(["free", "n5", "n4", "n3", "n2", "n1"]);
const localUserId = "local-user";

export async function getReadingDocuments() {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    return await listReadingDocuments(connection, localUserId);
  } finally {
    connection.release();
  }
}

export async function getPersonalVocabulary() {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    return await listSavedReadingItems(connection, localUserId);
  } finally {
    connection.release();
  }
}

export async function getReadingWorkspace(id: string): Promise<ReadingWorkspaceData | undefined> {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    const document = await getReadingDocument(connection, localUserId, id);
    if (!document) return undefined;
    const [dictionary, savedItems] = await Promise.all([
      listReadingDictionary(connection),
      listSavedReadingItems(connection, localUserId, id),
    ]);
    return {
      document,
      sentences: analyzeReadingText(document.body, dictionary),
      savedItems,
    };
  } finally {
    connection.release();
  }
}

export async function createReadingDocument(input: {
  title: unknown;
  body: unknown;
  level: unknown;
  sourceUrl?: unknown;
}): Promise<ReadingDocumentRecord> {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const body = typeof input.body === "string" ? input.body.trim() : "";
  const level = input.level as ReadingLevel;
  const sourceUrl = normalizeSourceUrl(input.sourceUrl);
  if (!title || title.length > 120) throw new Error("标题需为 1 至 120 个字符。");
  if (!body || body.length > 20_000) throw new Error("正文需为 1 至 20000 个字符。");
  if (!levels.has(level)) throw new Error("阅读难度无效。");
  const now = new Date().toISOString();
  const document: ReadingDocumentRecord = {
    id: `reading-${randomUUID()}`,
    userId: localUserId,
    title,
    body,
    level,
    sourceUrl,
    createdAt: now,
    updatedAt: now,
  };
  await withTransaction(async (connection) => {
    await insertReadingDocument(connection, document);
  });
  return document;
}

export async function removeReadingDocument(id: string): Promise<boolean> {
  return withTransaction(async (connection) => {
    const document = await getReadingDocument(connection, localUserId, id);
    if (!document) return false;
    await deleteReadingDocument(connection, localUserId, id);
    return true;
  });
}

export async function saveReadingItem(input: {
  documentId: unknown;
  itemType: unknown;
  surface: unknown;
  contextSentence: unknown;
}): Promise<SavedReadingItemRecord> {
  const documentId = stringValue(input.documentId);
  const itemType = input.itemType as SavedReadingItemType;
  const surface = stringValue(input.surface).trim();
  const contextSentence = stringValue(input.contextSentence).trim();
  if (!documentId || !surface || !contextSentence) throw new Error("收藏内容不完整。");
  if (surface.length > 500) throw new Error("单个收藏内容不能超过 500 个字符。");
  if (itemType !== "word" && itemType !== "sentence") throw new Error("收藏类型无效。");

  return withTransaction(async (connection) => {
    const document = await getReadingDocument(connection, localUserId, documentId);
    if (!document) throw new Error("阅读材料不存在。");
    if (!document.body.includes(contextSentence)) throw new Error("句子不属于当前材料。");
    const duplicate = await findSavedReadingItem(
      connection,
      localUserId,
      documentId,
      itemType,
      surface,
    );
    if (duplicate) return duplicate;

    const dictionary = await listReadingDictionary(connection);
    const word = itemType === "word"
      ? dictionary.find((entry) => entry.surface === surface || entry.reading === surface)
      : undefined;
    if (itemType === "word" && !word) throw new Error("本地词库尚未识别这个词语。");
    if (itemType === "sentence" && !contextSentence.includes(surface)) {
      throw new Error("收藏句子与材料内容不一致。");
    }

    const id = randomUUID();
    const knowledgeItemId = `reader-item-${id}`;
    const reading = word?.reading ?? null;
    const meaning = word?.meaning ?? `阅读句子：${document.title}`;
    const now = new Date().toISOString();
    const saved: SavedReadingItemRecord = {
      id: `reader-save-${id}`,
      userId: localUserId,
      documentId,
      itemType,
      surface,
      reading,
      meaning,
      contextSentence,
      knowledgeItemId,
      masteryLevel: null,
      dueAt: null,
      createdAt: now,
    };
    const item = personalKnowledgeItem(saved);
    const template = personalQuestionTemplate(saved);
    await insertPersonalKnowledgeItem(connection, item, template, saved);
    return saved;
  });
}

export async function removeSavedReadingItem(id: string): Promise<boolean> {
  return withTransaction((connection) => deleteSavedReadingItem(connection, localUserId, id));
}

function personalKnowledgeItem(saved: SavedReadingItemRecord): KnowledgeItemRecord {
  return {
    id: saved.knowledgeItemId,
    topicId: "topic-reader-personal",
    kind: saved.itemType === "word" ? "vocabulary" : "grammar",
    slug: saved.knowledgeItemId,
    title: saved.surface,
    content: {
      reading: saved.reading,
      meaning: saved.meaning,
      example: saved.contextSentence,
      source: "reading_lab",
    },
    difficulty: saved.itemType === "word" ? 1 : 1.2,
    primarySkill: saved.itemType === "word" ? "vocabulary" : "grammar",
    active: true,
  };
}

function personalQuestionTemplate(saved: SavedReadingItemRecord): QuestionTemplateRecord {
  return {
    id: `question-${saved.knowledgeItemId}-typed-recall`,
    primaryKnowledgeItemId: saved.knowledgeItemId,
    questionType: "typed_recall",
    prompt: {
      text: saved.meaning,
      instruction: saved.itemType === "word" ? "输入对应的日语词语" : "回忆并输入收藏的日语句子",
    },
    answer: { accepted: [saved.surface] },
    explanationId: null,
    difficulty: saved.itemType === "word" ? 1 : 1.2,
    active: true,
  };
}

function normalizeSourceUrl(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || value.length > 1000) throw new Error("来源链接无效。");
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("来源链接格式无效。");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("来源链接仅支持 http 或 https。");
  }
  return url.toString();
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}
