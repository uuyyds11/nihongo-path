import type { PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";

export function emptyPronunciationRecord(userId: string, itemId: string, today: string): PronunciationProgressRecord {
  return {
    id: `${userId}-pronunciation-${itemId}`,
    userId,
    itemId,
    status: "needs_practice",
    practiceCount: 0,
    lastPracticedAt: today,
    lastSelfRating: "needs_practice",
  };
}

export function applyPronunciationSelfRating(
  record: PronunciationProgressRecord,
  rating: PronunciationStatus,
  today: string
): PronunciationProgressRecord {
  return {
    ...record,
    status: rating,
    practiceCount: record.practiceCount + 1,
    lastPracticedAt: today,
    lastSelfRating: rating,
  };
}
