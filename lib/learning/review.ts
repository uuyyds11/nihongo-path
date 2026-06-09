import type { ProgressRecord } from "@/lib/learning/types";

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function daysBetween(start: string, end: string): number {
  const startTime = new Date(`${start}T00:00:00.000Z`).getTime();
  const endTime = new Date(`${end}T00:00:00.000Z`).getTime();
  return Math.floor((endTime - startTime) / 86400000);
}

export function applyAnswerResult(record: ProgressRecord, isCorrect: boolean, today: string): ProgressRecord {
  if (!isCorrect) {
    return {
      ...record,
      status: "learning",
      wrongCount: record.wrongCount + 1,
      lastReviewedAt: today,
      nextReviewAt: addDays(today, 1),
    };
  }

  const correctCount = record.correctCount + 1;
  const status = correctCount >= 4 ? "mastered" : correctCount >= 2 ? "familiar" : "learning";

  return {
    ...record,
    status,
    correctCount,
    lastReviewedAt: today,
    nextReviewAt: status === "mastered" ? addDays(today, 7) : addDays(today, 2),
  };
}

export function isDueForReview(record: ProgressRecord, today: string): boolean {
  if (record.nextReviewAt && record.nextReviewAt <= today) {
    return true;
  }

  if (!record.lastReviewedAt) {
    return record.status !== "mastered";
  }

  return daysBetween(record.lastReviewedAt, today) > 3;
}
