import type { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import { allKana } from "@/lib/content/kana";
import type { MasteryLevel, ReviewRating } from "@/lib/learning/core-types";
import type { StoredMemoryState, MasteryStateRecord } from "@/lib/learning/core-types";
import type {
  KanaModeProgressRecord,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

export const KANA_PROGRESS_DATA_MIGRATION_ID = "20260605_kana_progress_data";

const SEVEN_DAY_STABILITY = 7;
const DEFAULT_DIFFICULTY = 5;

export interface LegacyKanaProgressSummary {
  userId: string;
  itemId: string;
  modes: KanaModeProgressRecord[];
}

export interface MigratedKanaProgressState {
  memory: StoredMemoryState;
  mastery: MasteryStateRecord;
}

export interface KanaProgressMigrationResult {
  marker: string;
  alreadyApplied: boolean;
  migrated: number;
  skipped: number;
  noProgress: number;
}

type MarkerRow = RowDataPacket & { id: string };
type LegacyModeRow = RowDataPacket & KanaModeProgressRecord;
type LegacyPronunciationRow = RowDataPacket & PronunciationProgressRecord;

type ProgressAggregate = {
  userId: string;
  itemId: string;
  correctAttempts: number;
  wrongAttempts: number;
  totalAttempts: number;
  distinctQuestionTypes: number;
  strongestStatus: "learning" | "familiar" | "steady_or_mastered";
  lastAttemptAt: string | null;
};

export function mapLegacyKanaProgress(
  record: LegacyKanaProgressSummary,
  pronunciation: PronunciationProgressRecord | undefined,
  migratedAt: Date,
): MigratedKanaProgressState | undefined {
  const aggregate = aggregateLegacyProgress(record, pronunciation);

  if (aggregate.totalAttempts === 0) {
    return undefined;
  }

  const migratedAtIso = migratedAt.toISOString();
  const rating = ratingFromBalance(aggregate.correctAttempts, aggregate.wrongAttempts);
  const canUseReviewState = aggregate.strongestStatus === "steady_or_mastered";
  const memory: StoredMemoryState = {
    userId: aggregate.userId,
    knowledgeItemId: aggregate.itemId,
    dueAt: migratedAtIso,
    stability: canUseReviewState ? SEVEN_DAY_STABILITY : 1,
    difficulty: difficultyFromBalance(aggregate.correctAttempts, aggregate.wrongAttempts),
    elapsedDays: 0,
    scheduledDays: canUseReviewState ? SEVEN_DAY_STABILITY : 0,
    reps: aggregate.totalAttempts,
    lapses: aggregate.wrongAttempts,
    learningState: canUseReviewState ? "review" : "learning",
    lastReviewAt: aggregate.lastAttemptAt,
    lastRating: rating,
  };
  const level = masteryLevelForAggregate(aggregate);
  const score = masteryScoreForAggregate(aggregate, level);
  const mastery: MasteryStateRecord = {
    userId: aggregate.userId,
    knowledgeItemId: aggregate.itemId,
    level,
    score,
    totalAttempts: aggregate.totalAttempts,
    correctAttempts: aggregate.correctAttempts,
    distinctQuestionTypes: aggregate.distinctQuestionTypes,
    delayedCorrectReviews: 0,
    currentRetention: retentionFromBalance(aggregate.correctAttempts, aggregate.wrongAttempts),
    lastAttemptAt: aggregate.lastAttemptAt,
  };

  return { memory, mastery };
}

export async function migrateKanaProgress(
  pool: Pool,
  userId: string,
  migratedAt: Date,
): Promise<KanaProgressMigrationResult> {
  const connection = await pool.getConnection();

  try {
    const marker = await hasMigrationMarker(connection);
    if (marker) {
      return {
        marker: KANA_PROGRESS_DATA_MIGRATION_ID,
        alreadyApplied: true,
        migrated: 0,
        skipped: 0,
        noProgress: 0,
      };
    }

    const [modeRows] = await connection.execute<LegacyModeRow[]>(
      `SELECT id, userId, itemId, mode, status, srsLevel, correctCount, wrongCount,
              streak, lastPracticedAt, nextReviewAt
       FROM kana_mode_progress
       WHERE userId = ?`,
      [userId],
    );
    const [pronunciationRows] = await connection.execute<LegacyPronunciationRow[]>(
      `SELECT id, userId, itemId, status, practiceCount, lastPracticedAt, lastSelfRating
       FROM pronunciation_progress
       WHERE userId = ?`,
      [userId],
    );
    const modesByItem = groupModesByItem(modeRows);
    const pronunciationByItem = groupPronunciationByItem(pronunciationRows);
    let migrated = 0;
    let skipped = 0;
    let noProgress = 0;

    for (const kana of allKana) {
      const modeRecords = modesByItem.get(kana.id) ?? [];
      const mapped = mapLegacyKanaProgress(
        {
          userId,
          itemId: kana.id,
          modes: modeRecords,
        },
        pronunciationByItem.get(kana.id),
        migratedAt,
      );

      if (mapped === undefined) {
        noProgress += 1;
        continue;
      }

      if (await hasAnswerEvents(connection, userId, kana.id)) {
        skipped += 1;
        continue;
      }

      await upsertMigratedMemoryState(connection, mapped.memory, migratedAt);
      await upsertMigratedMasteryState(connection, mapped.mastery, migratedAt);
      migrated += 1;
    }

    await recordMigrationMarker(connection, migratedAt);

    return {
      marker: KANA_PROGRESS_DATA_MIGRATION_ID,
      alreadyApplied: false,
      migrated,
      skipped,
      noProgress,
    };
  } finally {
    connection.release();
  }
}

function aggregateLegacyProgress(
  record: LegacyKanaProgressSummary,
  pronunciation: PronunciationProgressRecord | undefined,
): ProgressAggregate {
  let correctAttempts = 0;
  let wrongAttempts = 0;
  let strongestStatus: ProgressAggregate["strongestStatus"] = "learning";
  let lastAttemptAt: string | null = null;
  const attemptedQuestionTypes = new Set<string>();

  for (const mode of record.modes) {
    const modeCorrect = Math.max(0, Number(mode.correctCount) || 0);
    const modeWrong = Math.max(0, Number(mode.wrongCount) || 0);

    correctAttempts += modeCorrect;
    wrongAttempts += modeWrong;
    if (modeCorrect + modeWrong > 0) {
      attemptedQuestionTypes.add(mode.mode);
      lastAttemptAt = laterIsoLike(lastAttemptAt, mode.lastPracticedAt);
    }

    if (mode.status === "familiar") {
      strongestStatus = strongestStatus === "learning" ? "familiar" : strongestStatus;
    }
    if (mode.status === "steady" || mode.status === "mastered") {
      strongestStatus = "steady_or_mastered";
    }
  }

  if (pronunciation !== undefined && pronunciation.practiceCount > 0) {
    correctAttempts += pronunciation.status === "steady" ? pronunciation.practiceCount : 0;
    wrongAttempts += pronunciation.status === "needs_practice" ? pronunciation.practiceCount : 0;
    attemptedQuestionTypes.add("pronunciation");
    lastAttemptAt = laterIsoLike(lastAttemptAt, pronunciation.lastPracticedAt);
    if (pronunciation.status === "steady") {
      strongestStatus = "steady_or_mastered";
    }
  }

  return {
    userId: record.userId,
    itemId: record.itemId,
    correctAttempts,
    wrongAttempts,
    totalAttempts: correctAttempts + wrongAttempts,
    distinctQuestionTypes: Math.min(2, attemptedQuestionTypes.size),
    strongestStatus,
    lastAttemptAt,
  };
}

function masteryLevelForAggregate(aggregate: ProgressAggregate): MasteryLevel {
  if (aggregate.wrongAttempts > 0) {
    return aggregate.correctAttempts >= 3 ? "familiar" : "learning";
  }

  if (aggregate.strongestStatus === "steady_or_mastered") {
    return "proficient";
  }

  if (aggregate.strongestStatus === "familiar") {
    return "familiar";
  }

  return "learning";
}

function masteryScoreForAggregate(
  aggregate: ProgressAggregate,
  level: MasteryLevel,
): number {
  const accuracy = aggregate.totalAttempts === 0
    ? 0
    : aggregate.correctAttempts / aggregate.totalAttempts;
  const breadth = aggregate.distinctQuestionTypes / 2;
  const base = clampRatio(accuracy * 0.7 + breadth * 0.2 + retentionFromBalance(
    aggregate.correctAttempts,
    aggregate.wrongAttempts,
  ) * 0.1);

  if (level === "proficient") {
    return Math.min(0.82, Math.max(0.72, base));
  }

  if (level === "familiar") {
    return Math.min(0.71, Math.max(0.55, base));
  }

  return Math.min(0.54, Math.max(0.2, base));
}

function ratingFromBalance(correctAttempts: number, wrongAttempts: number): ReviewRating {
  if (wrongAttempts > correctAttempts) {
    return "again";
  }

  if (wrongAttempts > 0) {
    return "hard";
  }

  return "good";
}

function retentionFromBalance(correctAttempts: number, wrongAttempts: number): number {
  const totalAttempts = correctAttempts + wrongAttempts;
  if (totalAttempts === 0) {
    return 0;
  }

  return clampRatio(correctAttempts / totalAttempts);
}

function difficultyFromBalance(correctAttempts: number, wrongAttempts: number): number {
  if (wrongAttempts > correctAttempts) {
    return DEFAULT_DIFFICULTY + 2;
  }

  if (wrongAttempts > 0) {
    return DEFAULT_DIFFICULTY + 1;
  }

  return DEFAULT_DIFFICULTY;
}

function laterIsoLike(current: string | null, candidate: string | null): string | null {
  if (candidate === null) {
    return current;
  }

  if (current === null) {
    return toIsoString(candidate);
  }

  const currentDate = new Date(current);
  const candidateDate = new Date(candidate);
  if (!Number.isFinite(candidateDate.getTime())) {
    return current;
  }

  if (!Number.isFinite(currentDate.getTime())) {
    return candidateDate.toISOString();
  }

  return candidateDate.getTime() > currentDate.getTime() ? candidateDate.toISOString() : current;
}

function toIsoString(value: string): string {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : value;
}

function groupModesByItem(rows: KanaModeProgressRecord[]) {
  const grouped = new Map<string, KanaModeProgressRecord[]>();
  for (const row of rows) {
    const current = grouped.get(row.itemId) ?? [];
    current.push(row);
    grouped.set(row.itemId, current);
  }

  return grouped;
}

function groupPronunciationByItem(rows: PronunciationProgressRecord[]) {
  const grouped = new Map<string, PronunciationProgressRecord>();
  for (const row of rows) {
    grouped.set(row.itemId, row);
  }

  return grouped;
}

async function hasMigrationMarker(connection: PoolConnection): Promise<boolean> {
  const [rows] = await connection.execute<MarkerRow[]>(
    "SELECT id FROM schema_migrations WHERE id = ? LIMIT 1",
    [KANA_PROGRESS_DATA_MIGRATION_ID],
  );

  return rows.length > 0;
}

async function hasAnswerEvents(
  connection: PoolConnection,
  userId: string,
  knowledgeItemId: string,
): Promise<boolean> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT id FROM answer_events WHERE userId = ? AND knowledgeItemId = ? LIMIT 1",
    [userId, knowledgeItemId],
  );

  return rows.length > 0;
}

async function upsertMigratedMemoryState(
  connection: PoolConnection,
  state: StoredMemoryState,
  migratedAt: Date,
): Promise<void> {
  await connection.execute(
    `INSERT INTO memory_states
      (userId, knowledgeItemId, dueAt, stability, difficulty, elapsedDays,
       scheduledDays, reps, lapses, learningState, lastReviewAt, lastRating, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       dueAt = VALUES(dueAt),
       stability = VALUES(stability),
       difficulty = VALUES(difficulty),
       elapsedDays = VALUES(elapsedDays),
       scheduledDays = VALUES(scheduledDays),
       reps = VALUES(reps),
       lapses = VALUES(lapses),
       learningState = VALUES(learningState),
       lastReviewAt = VALUES(lastReviewAt),
       lastRating = VALUES(lastRating),
       updatedAt = VALUES(updatedAt)`,
    [
      state.userId,
      state.knowledgeItemId,
      new Date(state.dueAt),
      state.stability,
      state.difficulty,
      state.elapsedDays,
      state.scheduledDays,
      state.reps,
      state.lapses,
      state.learningState,
      state.lastReviewAt === null ? null : new Date(state.lastReviewAt),
      state.lastRating,
      migratedAt,
    ],
  );
}

async function upsertMigratedMasteryState(
  connection: PoolConnection,
  state: MasteryStateRecord,
  migratedAt: Date,
): Promise<void> {
  await connection.execute(
    `INSERT INTO mastery_states
      (userId, knowledgeItemId, level, score, totalAttempts, correctAttempts,
       distinctQuestionTypes, delayedCorrectReviews, currentRetention, lastAttemptAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       level = VALUES(level),
       score = VALUES(score),
       totalAttempts = VALUES(totalAttempts),
       correctAttempts = VALUES(correctAttempts),
       distinctQuestionTypes = VALUES(distinctQuestionTypes),
       delayedCorrectReviews = VALUES(delayedCorrectReviews),
       currentRetention = VALUES(currentRetention),
       lastAttemptAt = VALUES(lastAttemptAt),
       updatedAt = VALUES(updatedAt)`,
    [
      state.userId,
      state.knowledgeItemId,
      state.level,
      state.score,
      state.totalAttempts,
      state.correctAttempts,
      state.distinctQuestionTypes,
      state.delayedCorrectReviews,
      state.currentRetention,
      state.lastAttemptAt === null ? null : new Date(state.lastAttemptAt),
      migratedAt,
    ],
  );
}

async function recordMigrationMarker(
  connection: PoolConnection,
  migratedAt: Date,
): Promise<void> {
  await connection.execute(
    "INSERT INTO schema_migrations (id, appliedAt) VALUES (?, ?)",
    [KANA_PROGRESS_DATA_MIGRATION_ID, migratedAt],
  );
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}
