import type { Pool, PoolConnection } from "mysql2/promise";
import { describe, expect, it, vi } from "vitest";
import { allKana } from "@/lib/content/kana";
import {
  KANA_PROGRESS_DATA_MIGRATION_ID,
  mapLegacyKanaProgress,
  migrateKanaProgress,
  type LegacyKanaProgressSummary,
} from "@/lib/db/migrations/migrate-kana-progress";
import type {
  KanaModeProgressRecord,
  KanaPracticeMode,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

type ExecuteCall = {
  sql: string;
  params: unknown[];
};

const migratedAt = new Date("2026-06-07T03:04:05.000Z");

function mode(
  overrides: Partial<KanaModeProgressRecord> = {},
): KanaModeProgressRecord {
  return {
    id: "mode-1",
    userId: "user-1",
    itemId: "kana-a",
    mode: "recognition",
    status: "learning",
    srsLevel: 1,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    lastPracticedAt: null,
    nextReviewAt: null,
    ...overrides,
  };
}

function pronunciation(
  overrides: Partial<PronunciationProgressRecord> = {},
): PronunciationProgressRecord {
  return {
    id: "pronunciation-1",
    userId: "user-1",
    itemId: "kana-a",
    status: "steady",
    practiceCount: 1,
    lastPracticedAt: "2026-06-06T00:00:00.000Z",
    lastSelfRating: "steady",
    ...overrides,
  };
}

function summary(
  modeRecords: KanaModeProgressRecord[],
): LegacyKanaProgressSummary {
  return {
    userId: modeRecords[0]?.userId ?? "user-1",
    itemId: modeRecords[0]?.itemId ?? "kana-a",
    modes: modeRecords,
  };
}

function createMigrationFakePool(options: {
  markerExists?: boolean;
  modeRows?: KanaModeProgressRecord[];
  pronunciationRows?: PronunciationProgressRecord[];
  eventItems?: string[];
} = {}) {
  const calls: ExecuteCall[] = [];
  const eventItems = new Set(options.eventItems ?? []);
  const execute = vi.fn(async (sql: string, params: unknown[] = []) => {
    calls.push({ sql, params: [...params] });

    if (sql.includes("SELECT id FROM schema_migrations")) {
      return [options.markerExists ? [{ id: KANA_PROGRESS_DATA_MIGRATION_ID }] : [], []];
    }

    if (sql.includes("FROM kana_mode_progress")) {
      return [options.modeRows ?? [], []];
    }

    if (sql.includes("FROM pronunciation_progress")) {
      return [options.pronunciationRows ?? [], []];
    }

    if (sql.includes("FROM answer_events")) {
      return [eventItems.has(String(params[1])) ? [{ id: "answer-1" }] : [], []];
    }

    return [[], []];
  });
  const connection = {
    execute,
    release: vi.fn(),
    destroy: vi.fn(),
  } as unknown as PoolConnection;
  const pool = {
    getConnection: vi.fn().mockResolvedValue(connection),
  } as unknown as Pool;

  return { pool, connection, calls };
}

function insertedTables(calls: ExecuteCall[]) {
  return calls
    .map((call) => call.sql.match(/INSERT INTO\s+(\w+)/)?.[1])
    .filter(Boolean);
}

describe("mapLegacyKanaProgress", () => {
  it("returns no derived rows when there are no attempts", () => {
    expect(
      mapLegacyKanaProgress(
        summary([mode({ correctCount: 0, wrongCount: 0 })]),
        pronunciation({ practiceCount: 0 }),
        migratedAt,
      ),
    ).toBeUndefined();
  });

  it("maps learning progress to learning memory due now", () => {
    const result = mapLegacyKanaProgress(
      summary([mode({ status: "learning", correctCount: 1 })]),
      undefined,
      migratedAt,
    );

    expect(result?.memory).toMatchObject({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      dueAt: migratedAt.toISOString(),
      learningState: "learning",
      reps: 1,
      lapses: 0,
      lastRating: "good",
    });
    expect(result?.mastery.level).toBe("learning");
  });

  it("maps familiar progress to learning FSRS state and familiar mastery below proficient", () => {
    const result = mapLegacyKanaProgress(
      summary([
        mode({ status: "familiar", correctCount: 3 }),
        mode({ id: "mode-2", mode: "listening", status: "familiar", correctCount: 2 }),
      ]),
      undefined,
      migratedAt,
    );

    expect(result?.memory.learningState).toBe("learning");
    expect(result?.mastery.level).toBe("familiar");
    expect(result?.mastery.score).toBeLessThan(0.72);
  });

  it("maps steady or mastered progress to review memory with seven-day stability but no mastered mastery", () => {
    const result = mapLegacyKanaProgress(
      summary([
        mode({ status: "mastered", correctCount: 6 }),
        mode({ id: "mode-2", mode: "kana_pair", status: "steady", correctCount: 4 }),
      ]),
      pronunciation({ status: "steady", practiceCount: 3 }),
      migratedAt,
    );

    expect(result?.memory).toMatchObject({
      learningState: "review",
      stability: 7,
      scheduledDays: 7,
      lastRating: "good",
    });
    expect(result?.mastery.level).toBe("proficient");
    expect(result?.mastery.level).not.toBe("mastered");
  });

  it("uses wrong answers as lapses and prevents high-level migration", () => {
    const result = mapLegacyKanaProgress(
      summary([mode({ status: "mastered", correctCount: 6, wrongCount: 2 })]),
      undefined,
      migratedAt,
    );

    expect(result?.memory.lapses).toBe(2);
    expect(result?.memory.lastRating).toBe("hard");
    expect(result?.mastery.level).toBe("familiar");
    expect(result?.mastery.level).not.toBe("mastered");
  });

  it("sets lastRating from correctness balance", () => {
    expect(
      mapLegacyKanaProgress(
        summary([mode({ correctCount: 1, wrongCount: 3 })]),
        undefined,
        migratedAt,
      )?.memory.lastRating,
    ).toBe("again");

    expect(
      mapLegacyKanaProgress(
        summary([mode({ correctCount: 3, wrongCount: 1 })]),
        undefined,
        migratedAt,
      )?.memory.lastRating,
    ).toBe("hard");

    expect(
      mapLegacyKanaProgress(
        summary([mode({ correctCount: 3, wrongCount: 0 })]),
        undefined,
        migratedAt,
      )?.memory.lastRating,
    ).toBe("good");
  });
});

describe("migrateKanaProgress", () => {
  it("skips a kana item when real Phase 1 answer events already exist", async () => {
    const skippedItemId = allKana[0].id;
    const migratedItemId = allKana[1].id;
    const { pool, calls } = createMigrationFakePool({
      modeRows: [
        mode({ itemId: skippedItemId, correctCount: 3, status: "familiar" }),
        mode({
          id: "mode-2",
          itemId: migratedItemId,
          mode: "listening" as KanaPracticeMode,
          correctCount: 2,
          status: "learning",
        }),
      ],
      eventItems: [skippedItemId],
    });

    const result = await migrateKanaProgress(pool, "user-1", migratedAt);

    expect(result).toMatchObject({
      marker: KANA_PROGRESS_DATA_MIGRATION_ID,
      migrated: 1,
      skipped: 1,
      alreadyApplied: false,
    });
    const memoryInserts = calls.filter((call) => call.sql.includes("INSERT INTO memory_states"));
    expect(memoryInserts).toHaveLength(1);
    expect(memoryInserts[0].params[1]).toBe(migratedItemId);
  });

  it("upserts mapped memory and mastery states, records the marker, and creates no answer events", async () => {
    const itemId = allKana[0].id;
    const { pool, calls } = createMigrationFakePool({
      modeRows: [mode({ itemId, correctCount: 3, status: "familiar" })],
    });

    const result = await migrateKanaProgress(pool, "user-1", migratedAt);

    expect(result.migrated).toBe(1);
    expect(insertedTables(calls)).toEqual(["memory_states", "mastery_states", "schema_migrations"]);
    expect(calls.some((call) => call.sql.includes("INSERT INTO answer_events"))).toBe(false);
    expect(calls[calls.length - 1]?.params).toEqual([KANA_PROGRESS_DATA_MIGRATION_ID, migratedAt]);
  });

  it("reports no progress for kana items without legacy attempts", async () => {
    const { pool } = createMigrationFakePool();

    const result = await migrateKanaProgress(pool, "user-1", migratedAt);

    expect(result.migrated).toBe(0);
    expect(result.skipped).toBe(0);
    expect(result.noProgress).toBe(allKana.length);
  });

  it("does not mutate derived states when the marker has already been applied", async () => {
    const { pool, calls } = createMigrationFakePool({
      markerExists: true,
      modeRows: [mode({ itemId: allKana[0].id, correctCount: 3, status: "familiar" })],
    });

    const result = await migrateKanaProgress(pool, "user-1", migratedAt);

    expect(result).toEqual({
      marker: KANA_PROGRESS_DATA_MIGRATION_ID,
      alreadyApplied: true,
      migrated: 0,
      skipped: 0,
      noProgress: 0,
    });
    expect(calls.some((call) => call.sql.includes("INSERT INTO memory_states"))).toBe(false);
    expect(calls.some((call) => call.sql.includes("INSERT INTO mastery_states"))).toBe(false);
    expect(calls.some((call) => call.sql.includes("INSERT INTO schema_migrations"))).toBe(false);
  });
});
