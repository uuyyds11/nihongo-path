import { allKana } from "@/lib/content/kana";
import type { KanaModeProgressRecord, KanaPhaseCode, PronunciationProgressRecord } from "@/lib/learning/types";

const oneDayMs = 86400000;
const intervalsByLevel = new Map([
  [0, 1],
  [1, 1],
  [2, 3],
  [3, 7],
  [4, 14],
]);

export const basicKanaIds = allKana.filter((item) => item.soundType === "清音").map((item) => item.id);
export const voicedKanaIds = allKana.filter((item) => item.soundType !== "清音").map((item) => item.id);

export function getKanaPhase(itemId: string): KanaPhaseCode {
  return basicKanaIds.includes(itemId) ? "basic" : "voiced";
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setTime(value.getTime() + days * oneDayMs);
  return value.toISOString().slice(0, 10);
}

export function emptyKanaModeRecord(
  userId: string,
  itemId: string,
  mode: KanaModeProgressRecord["mode"]
): KanaModeProgressRecord {
  return {
    id: `${userId}-${itemId}-${mode}`,
    userId,
    itemId,
    mode,
    status: "new",
    srsLevel: 0,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    lastPracticedAt: null,
    nextReviewAt: null,
  };
}

export function applyKanaModeAnswer(record: KanaModeProgressRecord, isCorrect: boolean, today: string): KanaModeProgressRecord {
  if (!isCorrect) {
    const status = record.status === "new" ? "new" : "learning";

    return {
      ...record,
      status,
      srsLevel: status === "new" ? 0 : 1,
      wrongCount: record.wrongCount + 1,
      streak: 0,
      lastPracticedAt: today,
      nextReviewAt: addDays(today, 1),
    };
  }

  const streak = record.streak + 1;
  const srsLevel = Math.min(4, streak);
  const status = srsLevel >= 4 ? "mastered" : srsLevel === 3 ? "steady" : srsLevel === 2 ? "familiar" : "learning";
  const interval = intervalsByLevel.get(srsLevel) ?? 1;

  return {
    ...record,
    status,
    srsLevel,
    correctCount: record.correctCount + 1,
    streak,
    lastPracticedAt: today,
    nextReviewAt: addDays(today, interval),
  };
}

export function isKanaModeMastered(record: KanaModeProgressRecord): boolean {
  return record.status === "mastered" && record.srsLevel >= 4;
}

export function isPronunciationStable(record: PronunciationProgressRecord | undefined): boolean {
  return Boolean(record && record.status === "steady" && record.lastSelfRating === "steady" && record.practiceCount >= 2);
}

export function isKanaPhaseComplete(
  phase: KanaPhaseCode,
  modeRecords: KanaModeProgressRecord[],
  pronunciationByItemId: Map<string, PronunciationProgressRecord>
): boolean {
  const ids = phase === "basic" ? basicKanaIds : voicedKanaIds;
  const requiredModes: Array<KanaModeProgressRecord["mode"]> = ["recognition", "listening", "kana_pair"];

  return ids.every((itemId) => {
    const modesReady = requiredModes.every((mode) => {
      const record = modeRecords.find((item) => item.itemId === itemId && item.mode === mode);
      return record ? isKanaModeMastered(record) : false;
    });

    return modesReady && isPronunciationStable(pronunciationByItemId.get(itemId));
  });
}
