import { getDb } from "@/lib/db/pool";
import {
  countDueReviews,
  getGrowthPronunciationEvidence,
  getGrowthReadingEvidence,
  listAnswerEventsSince,
  listCompletedStudyDatesSince,
  listGrowthListeningProgress,
  listGrowthOutputProgress,
} from "@/lib/db/repositories/growth-repository";
import { buildGrowthReport } from "@/lib/growth/summary";
import type { GrowthReport } from "@/lib/growth/types";

const localUserId = "local-user";

export async function getGrowthReport(now = new Date()): Promise<GrowthReport> {
  const today = now.toISOString().slice(0, 10);
  const sinceDate = addDays(new Date(`${today}T00:00:00.000Z`), -6)
    .toISOString()
    .slice(0, 10);
  const sinceDateTime = `${sinceDate}T00:00:00.000Z`;
  const db = await getDb();
  const connection = await db.getConnection();

  try {
    const [
      completedStudyDates,
      dueReviewCount,
      answerEvents,
      listeningProgress,
      outputProgress,
      reading,
      pronunciation,
    ] = await Promise.all([
      listCompletedStudyDatesSince(connection, localUserId, sinceDate),
      countDueReviews(connection, localUserId, now.toISOString()),
      listAnswerEventsSince(connection, localUserId, sinceDateTime),
      listGrowthListeningProgress(connection, localUserId),
      listGrowthOutputProgress(connection, localUserId),
      getGrowthReadingEvidence(connection, localUserId, sinceDateTime),
      getGrowthPronunciationEvidence(connection, localUserId),
    ]);

    return buildGrowthReport(
      {
        completedStudyDates,
        dueReviewCount,
        answerEvents,
        listeningProgress,
        outputProgress,
        reading,
        pronunciation,
      },
      now,
    );
  } finally {
    connection.release();
  }
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}
