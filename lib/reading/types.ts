export type ReadingLevel = "free" | "n5" | "n4" | "n3" | "n2" | "n1";
export type SavedReadingItemType = "word" | "sentence";

export interface ReadingDocumentRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  level: ReadingLevel;
  sourceUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingDocumentSummary {
  id: string;
  title: string;
  level: ReadingLevel;
  preview: string;
  savedItemCount: number;
  updatedAt: string;
}

export interface ReadingDictionaryEntry {
  knowledgeItemId: string;
  surface: string;
  reading: string | null;
  meaning: string;
  courseCode: string;
}

export interface ReadingToken {
  text: string;
  wordLike: boolean;
  entry: ReadingDictionaryEntry | null;
}

export interface ReadingSentence {
  id: string;
  text: string;
  tokens: ReadingToken[];
}

export interface SavedReadingItemRecord {
  id: string;
  userId: string;
  documentId: string;
  itemType: SavedReadingItemType;
  surface: string;
  reading: string | null;
  meaning: string;
  contextSentence: string;
  knowledgeItemId: string;
  masteryLevel: string | null;
  dueAt: string | null;
  createdAt: string;
}

export interface ReadingWorkspaceData {
  document: ReadingDocumentRecord;
  sentences: ReadingSentence[];
  savedItems: SavedReadingItemRecord[];
}
