# Kana Foundation Phase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Nihongo Path's first serious five-sound foundation phase with daily route tasks, mode-level SRS, listening drills, hiragana/katakana pairing, pronunciation follow-up, and grouped review.

**Architecture:** Keep the existing Next.js app shape. Add focused learning-domain modules under `lib/learning`, persist mode-level progress in SQLite, expose one mode-practice API, and let `/today`, `/kana`, and `/review` consume the same progress model. Reuse the existing pronunciation coach rather than rewriting it.

**Tech Stack:** Next.js 15, React 19, Tailwind CSS v4, Node 24 `node:sqlite`, Vitest, Playwright, local SQLite, Web Speech API, MediaRecorder.

---

## Project Context

Project root:

```text
C:\Users\Administrator\Documents\Codex\2026-05-30\skill\work\nihongo-path
```

Node is installed outside the normal PATH. Run project commands with:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH
```

This workspace is not a git repository. When this plan says "checkpoint", run the listed verification command and do not run `git commit`.

Source spec:

```text
docs/superpowers/specs/2026-06-01-kana-foundation-phase-design.md
```

## File Structure

Create:

- `lib/learning/kana-srs.ts` - pure SRS transitions and stage-completion helpers.
- `lib/learning/kana-mode-practice.ts` - pure helpers for creating and updating mode progress plus mistakes.
- `app/api/practice/kana-mode/route.ts` - API endpoint for recognition, listening, and kana-pair submissions.
- `components/kana/kana-training-card.tsx` - mode-aware practice card for recognition, listening, and kana-pair drills.
- `components/kana/kana-mode-tabs.tsx` - segmented control for kana modes.
- `tests/learning/kana-srs.test.ts` - unit tests for SRS and phase completion.
- `tests/learning/kana-mode-practice.test.ts` - unit tests for mistake and mode-progress updates.

Modify:

- `lib/learning/types.ts` - add mode, direction, progress, mistake, and daily-task view types.
- `lib/db/schema.ts` - add `kana_mode_progress`, `mistake_records`, and `daily_task_records`.
- `lib/learning/daily-plan.ts` - generate real kana foundation route tasks.
- `lib/app-data.ts` - load mode progress, pronunciation progress, grouped review, and daily route data.
- `components/kana/kana-learning-panel.tsx` - coordinate mode tabs, mode training, pronunciation card, and grid state.
- `components/kana/kana-grid.tsx` - display compact progress badges.
- `components/learning/today-flow.tsx` - render executable daily route cards.
- `app/today/page.tsx` - pass richer daily route data.
- `app/review/page.tsx` - render grouped weak areas.
- `e2e/nihongo-path.spec.ts` - cover daily route, mode switching, listening, kana-pair, and grouped review.
- Existing tests in `tests/learning/daily-plan.test.ts` and `tests/learning/review.test.ts` - update expectations to match the richer model.

## Task 1: Add Mode-Level Learning Types and SQLite Tables

**Files:**

- Modify: `lib/learning/types.ts`
- Modify: `lib/db/schema.ts`
- Test: `tests/learning/kana-srs.test.ts`

- [ ] **Step 1: Write the failing type-driven SRS test**

Create `tests/learning/kana-srs.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { applyKanaModeAnswer, isKanaModeMastered } from "@/lib/learning/kana-srs";
import type { KanaModeProgressRecord } from "@/lib/learning/types";

const baseRecord: KanaModeProgressRecord = {
  id: "local-user-kana-a-recognition",
  userId: "local-user",
  itemId: "kana-a",
  mode: "recognition",
  status: "new",
  srsLevel: 0,
  correctCount: 0,
  wrongCount: 0,
  streak: 0,
  lastPracticedAt: null,
  nextReviewAt: null,
};

describe("kana mode SRS", () => {
  it("promotes a mode record through mastered after four consecutive correct answers", () => {
    const day = "2026-06-01";
    const first = applyKanaModeAnswer(baseRecord, true, day);
    const second = applyKanaModeAnswer(first, true, day);
    const third = applyKanaModeAnswer(second, true, day);
    const fourth = applyKanaModeAnswer(third, true, day);

    expect(first.status).toBe("learning");
    expect(second.status).toBe("familiar");
    expect(third.status).toBe("steady");
    expect(fourth.status).toBe("mastered");
    expect(fourth.srsLevel).toBe(4);
    expect(fourth.nextReviewAt).toBe("2026-06-15");
    expect(isKanaModeMastered(fourth)).toBe(true);
  });

  it("resets streak and moves a wrong answer back to learning", () => {
    const updated = applyKanaModeAnswer(
      { ...baseRecord, status: "steady", srsLevel: 3, streak: 3, correctCount: 3 },
      false,
      "2026-06-01"
    );

    expect(updated.status).toBe("learning");
    expect(updated.streak).toBe(0);
    expect(updated.wrongCount).toBe(1);
    expect(updated.nextReviewAt).toBe("2026-06-02");
  });
});
```

- [ ] **Step 2: Run the focused test and confirm it fails**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-srs.test.ts
```

Expected: failure because `@/lib/learning/kana-srs` and `KanaModeProgressRecord` do not exist.

- [ ] **Step 3: Add learning types**

Modify `lib/learning/types.ts` by adding these exports below the existing status types:

```ts
export type KanaTrainingMode = "recognition" | "listening" | "kana_pair" | "pronunciation";
export type KanaPracticeMode = Exclude<KanaTrainingMode, "pronunciation">;
export type KanaPracticeDirection =
  | "hiragana_to_romaji"
  | "katakana_to_romaji"
  | "audio_to_hiragana"
  | "audio_to_katakana"
  | "hiragana_to_katakana"
  | "katakana_to_hiragana";
export type KanaPhaseCode = "basic" | "voiced";
export type DailyTaskStatus = "pending" | "completed" | "skipped";
```

Add these interfaces after `PronunciationProgressRecord`:

```ts
export interface KanaModeProgressRecord {
  id: string;
  userId: string;
  itemId: string;
  mode: KanaPracticeMode;
  status: ProgressStatus | "steady";
  srsLevel: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  lastPracticedAt: string | null;
  nextReviewAt: string | null;
}

export interface MistakeRecord {
  id: string;
  userId: string;
  itemId: string;
  mode: KanaTrainingMode;
  direction: KanaPracticeDirection | "pronunciation_self_rating";
  wrongCount: number;
  lastWrongAt: string | null;
  lastCorrectAt: string | null;
  active: number;
}

export interface DailyTaskRecord {
  id: string;
  userId: string;
  date: string;
  taskId: string;
  taskType: TaskType;
  mode: KanaTrainingMode | "summary";
  status: DailyTaskStatus;
  targetItemIdsJson: string;
  completedAt: string | null;
}

export interface KanaDailyTask extends DailyTask {
  mode: KanaTrainingMode | "summary";
  status: DailyTaskStatus;
  targetItemIds: string[];
}
```

- [ ] **Step 4: Add SQLite tables**

Modify `lib/db/schema.ts` by appending these `CREATE TABLE` statements inside `schemaSql`, after `pronunciation_progress`:

```sql

CREATE TABLE IF NOT EXISTS kana_mode_progress (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  itemId TEXT NOT NULL,
  mode TEXT NOT NULL,
  status TEXT NOT NULL,
  srsLevel INTEGER NOT NULL,
  correctCount INTEGER NOT NULL,
  wrongCount INTEGER NOT NULL,
  streak INTEGER NOT NULL,
  lastPracticedAt TEXT,
  nextReviewAt TEXT,
  UNIQUE(userId, itemId, mode)
);

CREATE TABLE IF NOT EXISTS mistake_records (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  itemId TEXT NOT NULL,
  mode TEXT NOT NULL,
  direction TEXT NOT NULL,
  wrongCount INTEGER NOT NULL,
  lastWrongAt TEXT,
  lastCorrectAt TEXT,
  active INTEGER NOT NULL,
  UNIQUE(userId, itemId, mode, direction)
);

CREATE TABLE IF NOT EXISTS daily_task_records (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  date TEXT NOT NULL,
  taskId TEXT NOT NULL,
  taskType TEXT NOT NULL,
  mode TEXT NOT NULL,
  status TEXT NOT NULL,
  targetItemIdsJson TEXT NOT NULL,
  completedAt TEXT,
  UNIQUE(userId, date, taskId)
);
```

- [ ] **Step 5: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-srs.test.ts
```

Expected: still failing only because `lib/learning/kana-srs.ts` is missing.

## Task 2: Implement Pure SRS and Phase Completion Logic

**Files:**

- Create: `lib/learning/kana-srs.ts`
- Modify: `tests/learning/kana-srs.test.ts`

- [ ] **Step 1: Extend the failing tests for phase completion**

Append to `tests/learning/kana-srs.test.ts`:

```ts
import { basicKanaIds, voicedKanaIds, getKanaPhase, isKanaPhaseComplete } from "@/lib/learning/kana-srs";

describe("kana phases", () => {
  it("keeps basic and voiced kana in separate phases", () => {
    expect(getKanaPhase("kana-a")).toBe("basic");
    expect(getKanaPhase("kana-ga")).toBe("voiced");
    expect(basicKanaIds).toHaveLength(46);
    expect(voicedKanaIds).toHaveLength(25);
  });

  it("requires every item in a phase to be mastered in recognition, listening, and kana pair modes", () => {
    const records: KanaModeProgressRecord[] = basicKanaIds.flatMap((itemId) =>
      (["recognition", "listening", "kana_pair"] as const).map((mode) => ({
        ...baseRecord,
        id: `local-user-${itemId}-${mode}`,
        itemId,
        mode,
        status: "mastered",
        srsLevel: 4,
        streak: 4,
      }))
    );

    expect(isKanaPhaseComplete("basic", records, new Map())).toBe(false);

    const pronunciation = new Map(
      basicKanaIds.map((itemId) => [
        itemId,
        {
          id: `local-user-${itemId}`,
          userId: "local-user",
          itemId,
          status: "steady" as const,
          practiceCount: 2,
          lastPracticedAt: "2026-06-01",
          lastSelfRating: "steady" as const,
        },
      ])
    );

    expect(isKanaPhaseComplete("basic", records, pronunciation)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the focused test and confirm it fails**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-srs.test.ts
```

Expected: failure because the SRS module is not implemented.

- [ ] **Step 3: Create the SRS module**

Create `lib/learning/kana-srs.ts` with:

```ts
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

export function emptyKanaModeRecord(userId: string, itemId: string, mode: KanaModeProgressRecord["mode"]): KanaModeProgressRecord {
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
```

- [ ] **Step 4: Run the SRS tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-srs.test.ts
```

Expected: all tests in `kana-srs.test.ts` pass.

- [ ] **Step 5: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: existing tests may fail where they still expect the old daily-plan shape. Leave those failures for Task 4.

## Task 3: Implement Mode Practice and Mistake Logic

**Files:**

- Create: `lib/learning/kana-mode-practice.ts`
- Create: `tests/learning/kana-mode-practice.test.ts`
- Create: `app/api/practice/kana-mode/route.ts`

- [ ] **Step 1: Write the pure helper tests**

Create `tests/learning/kana-mode-practice.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { applyKanaPracticeResult, emptyMistakeRecord } from "@/lib/learning/kana-mode-practice";
import { emptyKanaModeRecord } from "@/lib/learning/kana-srs";

describe("kana mode practice", () => {
  it("creates an active mistake record when an answer is wrong", () => {
    const result = applyKanaPracticeResult({
      progress: emptyKanaModeRecord("local-user", "kana-a", "listening"),
      mistake: undefined,
      isCorrect: false,
      direction: "audio_to_hiragana",
      today: "2026-06-01",
    });

    expect(result.progress.wrongCount).toBe(1);
    expect(result.mistake?.active).toBe(1);
    expect(result.mistake?.wrongCount).toBe(1);
    expect(result.mistake?.lastWrongAt).toBe("2026-06-01");
  });

  it("marks an existing mistake inactive after a correct answer", () => {
    const mistake = emptyMistakeRecord("local-user", "kana-a", "kana_pair", "hiragana_to_katakana");
    const result = applyKanaPracticeResult({
      progress: emptyKanaModeRecord("local-user", "kana-a", "kana_pair"),
      mistake: { ...mistake, active: 1, wrongCount: 2, lastWrongAt: "2026-05-31" },
      isCorrect: true,
      direction: "hiragana_to_katakana",
      today: "2026-06-01",
    });

    expect(result.progress.correctCount).toBe(1);
    expect(result.mistake?.active).toBe(0);
    expect(result.mistake?.lastCorrectAt).toBe("2026-06-01");
  });
});
```

- [ ] **Step 2: Run the helper tests and confirm failure**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-mode-practice.test.ts
```

Expected: failure because `kana-mode-practice.ts` does not exist.

- [ ] **Step 3: Implement the pure helper**

Create `lib/learning/kana-mode-practice.ts` with:

```ts
import { applyKanaModeAnswer } from "@/lib/learning/kana-srs";
import type { KanaPracticeDirection, KanaPracticeMode, KanaModeProgressRecord, MistakeRecord } from "@/lib/learning/types";

interface ApplyKanaPracticeResultInput {
  progress: KanaModeProgressRecord;
  mistake: MistakeRecord | undefined;
  isCorrect: boolean;
  direction: KanaPracticeDirection;
  today: string;
}

export function emptyMistakeRecord(
  userId: string,
  itemId: string,
  mode: KanaPracticeMode,
  direction: KanaPracticeDirection
): MistakeRecord {
  return {
    id: `${userId}-${itemId}-${mode}-${direction}`,
    userId,
    itemId,
    mode,
    direction,
    wrongCount: 0,
    lastWrongAt: null,
    lastCorrectAt: null,
    active: 0,
  };
}

export function applyKanaPracticeResult(input: ApplyKanaPracticeResultInput) {
  const progress = applyKanaModeAnswer(input.progress, input.isCorrect, input.today);
  const baseMistake = input.mistake ?? emptyMistakeRecord(input.progress.userId, input.progress.itemId, input.progress.mode, input.direction);

  const mistake: MistakeRecord = input.isCorrect
    ? {
        ...baseMistake,
        lastCorrectAt: input.today,
        active: 0,
      }
    : {
        ...baseMistake,
        wrongCount: baseMistake.wrongCount + 1,
        lastWrongAt: input.today,
        active: 1,
      };

  return { progress, mistake };
}

export function isKanaPracticeMode(value: unknown): value is KanaPracticeMode {
  return value === "recognition" || value === "listening" || value === "kana_pair";
}

export function isKanaPracticeDirection(value: unknown): value is KanaPracticeDirection {
  return (
    value === "hiragana_to_romaji" ||
    value === "katakana_to_romaji" ||
    value === "audio_to_hiragana" ||
    value === "audio_to_katakana" ||
    value === "hiragana_to_katakana" ||
    value === "katakana_to_hiragana"
  );
}
```

- [ ] **Step 4: Run helper tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-mode-practice.test.ts
```

Expected: pass.

- [ ] **Step 5: Implement the mode-practice API**

Create `app/api/practice/kana-mode/route.ts` with:

```ts
import { NextResponse } from "next/server";
import { allKana } from "@/lib/content/kana";
import { getDb } from "@/lib/db/client";
import { applyKanaPracticeResult, isKanaPracticeDirection, isKanaPracticeMode } from "@/lib/learning/kana-mode-practice";
import { emptyKanaModeRecord } from "@/lib/learning/kana-srs";
import type { KanaModeProgressRecord, KanaPracticeDirection, KanaPracticeMode, MistakeRecord } from "@/lib/learning/types";

interface KanaModePayload {
  itemId: string;
  mode: KanaPracticeMode;
  direction: KanaPracticeDirection;
  isCorrect: boolean;
}

const localUserId = "local-user";

export async function POST(request: Request) {
  let payload: KanaModePayload;
  try {
    payload = await request.json() as KanaModePayload;
  } catch {
    return NextResponse.json({ error: "需要提交五十音训练数据。" }, { status: 400 });
  }

  if (!payload.itemId || !isKanaPracticeMode(payload.mode) || !isKanaPracticeDirection(payload.direction) || typeof payload.isCorrect !== "boolean") {
    return NextResponse.json({ error: "需要 itemId、mode、direction 和 isCorrect。" }, { status: 400 });
  }

  if (!allKana.some((item) => item.id === payload.itemId)) {
    return NextResponse.json({ error: "未知的假名项目。" }, { status: 400 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const db = getDb();
  const progressRow = db
    .prepare("SELECT * FROM kana_mode_progress WHERE userId = ? AND itemId = ? AND mode = ?")
    .get(localUserId, payload.itemId, payload.mode) as unknown as KanaModeProgressRecord | undefined;
  const mistakeRow = db
    .prepare("SELECT * FROM mistake_records WHERE userId = ? AND itemId = ? AND mode = ? AND direction = ?")
    .get(localUserId, payload.itemId, payload.mode, payload.direction) as unknown as MistakeRecord | undefined;

  const result = applyKanaPracticeResult({
    progress: progressRow ?? emptyKanaModeRecord(localUserId, payload.itemId, payload.mode),
    mistake: mistakeRow,
    isCorrect: payload.isCorrect,
    direction: payload.direction,
    today,
  });

  db.prepare(`
    INSERT INTO kana_mode_progress (id, userId, itemId, mode, status, srsLevel, correctCount, wrongCount, streak, lastPracticedAt, nextReviewAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(userId, itemId, mode) DO UPDATE SET
      status = excluded.status,
      srsLevel = excluded.srsLevel,
      correctCount = excluded.correctCount,
      wrongCount = excluded.wrongCount,
      streak = excluded.streak,
      lastPracticedAt = excluded.lastPracticedAt,
      nextReviewAt = excluded.nextReviewAt
  `).run(
    result.progress.id,
    result.progress.userId,
    result.progress.itemId,
    result.progress.mode,
    result.progress.status,
    result.progress.srsLevel,
    result.progress.correctCount,
    result.progress.wrongCount,
    result.progress.streak,
    result.progress.lastPracticedAt,
    result.progress.nextReviewAt
  );

  db.prepare(`
    INSERT INTO mistake_records (id, userId, itemId, mode, direction, wrongCount, lastWrongAt, lastCorrectAt, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(userId, itemId, mode, direction) DO UPDATE SET
      wrongCount = excluded.wrongCount,
      lastWrongAt = excluded.lastWrongAt,
      lastCorrectAt = excluded.lastCorrectAt,
      active = excluded.active
  `).run(
    result.mistake.id,
    result.mistake.userId,
    result.mistake.itemId,
    result.mistake.mode,
    result.mistake.direction,
    result.mistake.wrongCount,
    result.mistake.lastWrongAt,
    result.mistake.lastCorrectAt,
    result.mistake.active
  );

  return NextResponse.json({ progress: result.progress, mistake: result.mistake });
}
```

- [ ] **Step 6: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/kana-srs.test.ts tests/learning/kana-mode-practice.test.ts
```

Expected: both test files pass.

## Task 4: Upgrade Daily Route Generation

**Files:**

- Modify: `lib/learning/daily-plan.ts`
- Modify: `tests/learning/daily-plan.test.ts`
- Modify: `lib/app-data.ts`

- [ ] **Step 1: Replace daily-plan tests with kana foundation expectations**

Replace `tests/learning/daily-plan.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { buildDailyPlan } from "@/lib/learning/daily-plan";

describe("buildDailyPlan", () => {
  it("creates a real kana foundation route for a beginner", () => {
    const plan = buildDailyPlan({
      stageCode: "kana",
      completedKanaCount: 0,
      dueReviewCount: 0,
      phase: "basic",
      newItemIds: ["kana-a", "kana-i", "kana-u", "kana-e", "kana-o"],
      dueItemIds: [],
    }, "2026-06-01");

    expect(plan.stageCode).toBe("kana");
    expect(plan.tasks.map((task) => task.mode)).toEqual(["summary", "recognition", "listening", "kana_pair", "pronunciation", "summary"]);
    expect(plan.tasks[1].targetItemIds).toEqual(["kana-a", "kana-i", "kana-u", "kana-e", "kana-o"]);
    expect(plan.tasks[2].title).toContain("听音");
  });

  it("puts due review before new learning", () => {
    const plan = buildDailyPlan({
      stageCode: "kana",
      completedKanaCount: 0,
      dueReviewCount: 2,
      phase: "basic",
      newItemIds: ["kana-ka", "kana-ki"],
      dueItemIds: ["kana-a", "kana-i"],
    }, "2026-06-01");

    expect(plan.tasks[0].id).toBe("review-due");
    expect(plan.tasks[0].targetItemIds).toEqual(["kana-a", "kana-i"]);
  });
});
```

- [ ] **Step 2: Run daily-plan tests and confirm failure**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/daily-plan.test.ts
```

Expected: failure because `buildDailyPlan` does not accept `phase`, `newItemIds`, or `dueItemIds`.

- [ ] **Step 3: Replace `lib/learning/daily-plan.ts` with richer route logic**

Replace the file with:

```ts
import type { DailyTask, KanaDailyTask, KanaPhaseCode, StageCode } from "@/lib/learning/types";

export interface BuildDailyPlanInput {
  stageCode: StageCode;
  completedKanaCount: number;
  dueReviewCount: number;
  phase?: KanaPhaseCode;
  newItemIds?: string[];
  dueItemIds?: string[];
}

export interface DailyPlanView {
  date: string;
  stageCode: StageCode;
  phase: KanaPhaseCode | "n5";
  estimatedMinutes: number;
  tasks: KanaDailyTask[];
}

function task(input: DailyTask & Pick<KanaDailyTask, "mode" | "status" | "targetItemIds">): KanaDailyTask {
  return input;
}

export function buildDailyPlan(input: BuildDailyPlanInput, date = new Date().toISOString().slice(0, 10)): DailyPlanView {
  if (input.stageCode === "n5" || input.completedKanaCount >= 71) {
    return {
      date,
      stageCode: "n5",
      phase: "n5",
      estimatedMinutes: 26,
      tasks: [
        task({ id: "review-due", title: `复习 ${Math.max(input.dueReviewCount, 3)} 个待巩固项目`, description: "回顾薄弱的假名和最近答错的内容。", taskType: "review", estimatedMinutes: 5, href: "/review", mode: "summary", status: "pending", targetItemIds: input.dueItemIds ?? [] }),
        task({ id: "learn-n5-vocab", title: "学习 N5 高频词汇", description: "掌握 10 个初级高频词。", taskType: "learn", estimatedMinutes: 8, href: "/library", mode: "summary", status: "pending", targetItemIds: [] }),
        task({ id: "practice-n5-grammar", title: "练习 1 个 N5 语法点", description: "阅读一个句型，并用短例句理解它。", taskType: "practice", estimatedMinutes: 8, href: "/library", mode: "summary", status: "pending", targetItemIds: [] }),
        task({ id: "quiz-n5", title: "完成 N5 小测", description: "用 5 道题检查今天的学习内容。", taskType: "quiz", estimatedMinutes: 5, href: "/today", mode: "summary", status: "pending", targetItemIds: [] }),
      ],
    };
  }

  const phase = input.phase ?? "basic";
  const newItemIds = input.newItemIds?.slice(0, 5) ?? [];
  const dueItemIds = input.dueItemIds ?? [];
  const focusIds = dueItemIds.length > 0 ? dueItemIds : newItemIds;

  return {
    date,
    stageCode: "kana",
    phase,
    estimatedMinutes: 30,
    tasks: [
      task({ id: "review-due", title: dueItemIds.length > 0 ? `复习 ${dueItemIds.length} 个到期假名` : "检查今日基础状态", description: dueItemIds.length > 0 ? "先处理到期 SRS 和昨日薄弱内容。" : "今天没有到期项目，先用新内容热身。", taskType: "review", estimatedMinutes: 4, href: "/review", mode: "summary", status: "pending", targetItemIds: dueItemIds }),
      task({ id: "recognition-drill", title: "认读训练", description: "看到假名，选择正确罗马音。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=recognition", mode: "recognition", status: "pending", targetItemIds: focusIds }),
      task({ id: "listening-drill", title: "听音辨假名", description: "播放读音，选择对应平假名或片假名。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=listening", mode: "listening", status: "pending", targetItemIds: focusIds }),
      task({ id: "kana-pair-drill", title: "平片互认", description: "把平假名和片假名配对。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=kana_pair", mode: "kana_pair", status: "pending", targetItemIds: focusIds }),
      task({ id: "pronunciation-drill", title: "发音跟读", description: "播放标准音、录音回放，并标记是否读稳。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=pronunciation", mode: "pronunciation", status: "pending", targetItemIds: focusIds }),
      task({ id: "daily-quiz", title: "今日小测", description: "混合检查今天的新内容和薄弱项。正确率目标不低于 85%。", taskType: "quiz", estimatedMinutes: 5, href: "/today", mode: "summary", status: "pending", targetItemIds: focusIds }),
    ],
  };
}
```

- [ ] **Step 4: Update app-data to compute target IDs**

Modify `lib/app-data.ts` in `getDashboardData()` so stage selection is based on the new phase completion rules instead of the old `progress_records` count:

```ts
  const modeProgress = db.prepare("SELECT * FROM kana_mode_progress WHERE userId = ?").all(localUserId) as unknown as KanaModeProgressRecord[];
  const pronunciationProgress = db.prepare("SELECT * FROM pronunciation_progress WHERE userId = ?").all(localUserId) as unknown as PronunciationProgressRecord[];
  const pronunciationByItemId = new Map(pronunciationProgress.map((item) => [item.itemId, toPlainPronunciationRecord(item)]));
  const basicDone = isKanaPhaseComplete("basic", modeProgress, pronunciationByItemId);
  const voicedDone = isKanaPhaseComplete("voiced", modeProgress, pronunciationByItemId);
  const phase = basicDone ? "voiced" : "basic";
  const phaseIds = phase === "basic" ? basicKanaIds : voicedKanaIds;
  const dueItemIds = [...new Set(modeProgress.filter((item) => item.nextReviewAt && item.nextReviewAt <= today).map((item) => item.itemId))].slice(0, 10);
  const learnedIds = new Set(modeProgress.map((item) => item.itemId));
  const newItemIds = phaseIds.filter((itemId) => !learnedIds.has(itemId)).slice(0, 5);
  const completedKanaCount = modeProgress.filter((item) => item.mode === "recognition" && item.status === "mastered").length;
  const dueReviewCount = dueItemIds.length;
  const stageCode = basicDone && voicedDone ? "n5" : "kana";
```

Update the `buildDailyPlan` call to:

```ts
    plan: buildDailyPlan({ stageCode, completedKanaCount, dueReviewCount, phase, newItemIds, dueItemIds }, today),
```

Add imports at the top:

```ts
import { basicKanaIds, isKanaPhaseComplete, voicedKanaIds } from "@/lib/learning/kana-srs";
import type { KanaModeProgressRecord, LearningStage, MistakeRecord, ProgressRecord, PronunciationProgressRecord } from "@/lib/learning/types";
```

- [ ] **Step 5: Run daily-plan tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/daily-plan.test.ts
```

Expected: pass.

- [ ] **Step 6: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: unit tests pass except any UI tests that still expect old review rendering. Resolve those in Task 6.

## Task 5: Add Mode-Aware Kana Training UI

**Files:**

- Create: `components/kana/kana-mode-tabs.tsx`
- Create: `components/kana/kana-training-card.tsx`
- Modify: `components/kana/kana-learning-panel.tsx`
- Modify: `components/kana/kana-grid.tsx`

- [ ] **Step 1: Create mode tabs**

Create `components/kana/kana-mode-tabs.tsx`:

```tsx
"use client";

import type { KanaTrainingMode } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

const modes: Array<{ value: KanaTrainingMode; label: string }> = [
  { value: "recognition", label: "认读" },
  { value: "listening", label: "听音" },
  { value: "kana_pair", label: "平片互认" },
  { value: "pronunciation", label: "发音" },
];

export function KanaModeTabs({ value, onChange }: { value: KanaTrainingMode; onChange: (mode: KanaTrainingMode) => void }) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="五十音训练模式">
      {modes.map((mode) => (
        <button
          key={mode.value}
          type="button"
          className={cn(
            "min-h-11 rounded-lg border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
            value === mode.value ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-950 hover:border-red-700"
          )}
          onClick={() => onChange(mode.value)}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create training card**

Create `components/kana/kana-training-card.tsx`:

```tsx
"use client";

import { Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSpeechSynthesis } from "@/components/kana/use-speech-synthesis";
import type { KanaItem, KanaModeProgressRecord, KanaPracticeDirection, KanaPracticeMode } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaTrainingCardProps {
  allKana: KanaItem[];
  current: KanaItem;
  currentIndex: number;
  mode: KanaPracticeMode;
  progress: KanaModeProgressRecord | null;
  onProgress: (record: KanaModeProgressRecord) => void;
  onNext: () => void;
}

function directionFor(mode: KanaPracticeMode): KanaPracticeDirection {
  if (mode === "listening") return "audio_to_hiragana";
  if (mode === "kana_pair") return "hiragana_to_katakana";
  return "hiragana_to_romaji";
}

function promptFor(mode: KanaPracticeMode, current: KanaItem) {
  if (mode === "listening") return { label: "听音辨假名", title: "这个读音是哪一个假名？", display: "♪" };
  if (mode === "kana_pair") return { label: "平片互认", title: "这个平假名对应哪个片假名？", display: current.hiragana };
  return { label: "认读", title: "这个假名怎么读？", display: current.hiragana };
}

export function KanaTrainingCard({ allKana, current, currentIndex, mode, progress, onProgress, onNext }: KanaTrainingCardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const speech = useSpeechSynthesis();
  const prompt = promptFor(mode, current);
  const answer = mode === "kana_pair" ? current.katakana : mode === "listening" ? current.hiragana : current.romaji;
  const options = useMemo(() => {
    const rotated = [...allKana.slice(currentIndex + 1), ...allKana.slice(0, currentIndex + 1)].filter((item) => item.id !== current.id);
    const distractors = rotated.slice(0, 3).map((item) => mode === "kana_pair" ? item.katakana : mode === "listening" ? item.hiragana : item.romaji);
    return [...new Set([...distractors, answer])].sort();
  }, [allKana, answer, current.id, currentIndex, mode]);

  async function submit(option: string) {
    setSelected(option);
    const isCorrect = option === answer;
    const response = await fetch("/api/practice/kana-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, mode, direction: directionFor(mode), isCorrect }),
    });
    const result = await response.json() as { progress?: KanaModeProgressRecord; error?: string };
    if (!response.ok || !result.progress) {
      setMessage(result.error ?? "训练结果保存失败。");
      return;
    }
    onProgress(result.progress);
    setMessage(isCorrect ? "答对了。" : `还差一点。正确答案是：${answer}。`);
  }

  return (
    <section className="grid gap-5 rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">{prompt.label} · {current.row}</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">{prompt.title}</h2>
      </div>
      <div className="grid min-h-56 place-items-center rounded-lg border border-stone-200 bg-white p-6 text-stone-950">
        <div className="text-center">
          <strong className="block text-8xl font-semibold">{prompt.display}</strong>
          {mode === "listening" ? (
            <button type="button" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800" onClick={() => speech.speak(current)}>
              <Volume2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {speech.isSpeaking ? "播放中" : "播放标准音"}
            </button>
          ) : (
            <span className="mt-3 block text-base font-semibold text-stone-500">{mode === "kana_pair" ? "选择片假名" : "选择 romaji"}</span>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((option) => (
          <button key={option} type="button" className={cn("min-h-12 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700", selected === option && "border-red-700 ring-1 ring-red-700")} onClick={() => void submit(option)}>
            {option}
          </button>
        ))}
      </div>
      {message ? <p className={cn("text-sm font-semibold", selected === answer ? "text-green-700" : "text-red-800")}>{message}</p> : <p className="text-sm text-stone-600">{current.hint}</p>}
      {speech.message ? <p className="rounded-lg border border-stone-200 bg-white p-3 text-sm text-stone-600">{speech.message.text}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500">当前状态：{progress?.status ?? "new"}</p>
        <button type="button" className="inline-flex min-h-11 rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white hover:bg-red-800" onClick={() => { setSelected(null); setMessage(null); onNext(); }}>
          下一个假名
        </button>
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Update learning panel to route modes**

Modify `components/kana/kana-learning-panel.tsx`:

```tsx
"use client";

import { useMemo, useState } from "react";
import { KanaGrid } from "@/components/kana/kana-grid";
import { KanaModeTabs } from "@/components/kana/kana-mode-tabs";
import { KanaPractice } from "@/components/kana/kana-practice";
import { KanaTrainingCard } from "@/components/kana/kana-training-card";
import type { KanaItem, KanaModeProgressRecord, KanaTrainingMode, PronunciationProgressRecord } from "@/lib/learning/types";

interface KanaLearningPanelProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  initialModeProgress: KanaModeProgressRecord[];
  initialPronunciationProgress: PronunciationProgressRecord[];
}

export function KanaLearningPanel({ kanaRows, initialModeProgress, initialPronunciationProgress }: KanaLearningPanelProps) {
  const allKana = useMemo(() => kanaRows.flatMap((row) => row.items), [kanaRows]);
  const [mode, setMode] = useState<KanaTrainingMode>("recognition");
  const [selectedId, setSelectedId] = useState(allKana[0]?.id ?? "kana-a");
  const [modeProgressByKey, setModeProgressByKey] = useState(() => new Map(initialModeProgress.map((record) => [`${record.itemId}-${record.mode}`, record])));
  const [pronunciationByItemId, setPronunciationByItemId] = useState(() => new Map(initialPronunciationProgress.map((record) => [record.itemId, record])));
  const selectedIndex = Math.max(0, allKana.findIndex((item) => item.id === selectedId));
  const selectedKana = allKana[selectedIndex] ?? allKana[0];

  function selectNextKana() {
    const next = allKana[(selectedIndex + 1) % allKana.length];
    if (next) setSelectedId(next.id);
  }

  function updateModeProgress(record: KanaModeProgressRecord) {
    setModeProgressByKey((current) => {
      const next = new Map(current);
      next.set(`${record.itemId}-${record.mode}`, record);
      return next;
    });
  }

  function updatePronunciationProgress(record: PronunciationProgressRecord) {
    setPronunciationByItemId((current) => {
      const next = new Map(current);
      next.set(record.itemId, record);
      return next;
    });
  }

  return (
    <>
      <KanaModeTabs value={mode} onChange={setMode} />
      {mode === "pronunciation" ? (
        <KanaPractice
          key={`${selectedKana.id}-pronunciation`}
          allKana={allKana}
          current={selectedKana}
          currentIndex={selectedIndex}
          pronunciationProgress={pronunciationByItemId.get(selectedKana.id) ?? null}
          onNext={selectNextKana}
          onPronunciationProgress={updatePronunciationProgress}
        />
      ) : (
        <KanaTrainingCard
          key={`${selectedKana.id}-${mode}`}
          allKana={allKana}
          current={selectedKana}
          currentIndex={selectedIndex}
          mode={mode}
          progress={modeProgressByKey.get(`${selectedKana.id}-${mode}`) ?? null}
          onProgress={updateModeProgress}
          onNext={selectNextKana}
        />
      )}
      <KanaGrid kanaRows={kanaRows} selectedId={selectedKana.id} onSelect={setSelectedId} progressByKey={modeProgressByKey} pronunciationByItemId={pronunciationByItemId} />
    </>
  );
}
```

- [ ] **Step 4: Update `KanaGrid` props and badges**

Modify `components/kana/kana-grid.tsx` props:

```ts
import type { KanaItem, KanaModeProgressRecord, PronunciationProgressRecord } from "@/lib/learning/types";

interface KanaGridProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  selectedId: string;
  onSelect: (itemId: string) => void;
  progressByKey: Map<string, KanaModeProgressRecord>;
  pronunciationByItemId: Map<string, PronunciationProgressRecord>;
}
```

Inside each item button, after the romaji `<small>`, add:

```tsx
<span className="mt-2 block text-xs font-semibold text-stone-500">
  {progressByKey.get(`${item.id}-recognition`)?.status ?? "new"} / {pronunciationByItemId.get(item.id)?.status === "needs_practice" ? "发音不稳" : "发音"}
</span>
```

- [ ] **Step 5: Update kana page data contract**

Modify `getKanaPageData()` in `lib/app-data.ts` to load mode progress:

```ts
  const modeProgress = db
    .prepare("SELECT * FROM kana_mode_progress WHERE userId = ?")
    .all(localUserId) as unknown as KanaModeProgressRecord[];
```

Return:

```ts
    modeProgress: modeProgress.map(toPlainKanaModeRecord),
```

Add helper:

```ts
function toPlainKanaModeRecord(record: KanaModeProgressRecord): KanaModeProgressRecord {
  return {
    id: record.id,
    userId: record.userId,
    itemId: record.itemId,
    mode: record.mode,
    status: record.status,
    srsLevel: record.srsLevel,
    correctCount: record.correctCount,
    wrongCount: record.wrongCount,
    streak: record.streak,
    lastPracticedAt: record.lastPracticedAt,
    nextReviewAt: record.nextReviewAt,
  };
}
```

Modify `app/kana/page.tsx`:

```tsx
<KanaLearningPanel
  kanaRows={data.kanaRows}
  initialModeProgress={data.modeProgress}
  initialPronunciationProgress={data.pronunciationProgress}
/>
```

- [ ] **Step 6: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: unit tests pass. Type errors may still appear in build until review data is updated in Task 6.

## Task 6: Upgrade Review Data and Page Grouping

**Files:**

- Modify: `lib/app-data.ts`
- Modify: `app/review/page.tsx`
- Modify: `tests/learning/review.test.ts`

- [ ] **Step 1: Add grouped review view types**

In `lib/app-data.ts`, replace `ReviewViewItem` with:

```ts
export interface ReviewViewItem {
  id: string;
  itemId: string;
  label: string;
  mode: string;
  statusLabel: string;
  detail: string;
}

export interface ReviewViewGroup {
  id: string;
  title: string;
  items: ReviewViewItem[];
}
```

- [ ] **Step 2: Replace `getReviewData()` grouping logic**

Use this implementation:

```ts
export function getReviewData() {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const modeRows = db
    .prepare("SELECT * FROM kana_mode_progress WHERE userId = ? AND (nextReviewAt <= ? OR status != ?) ORDER BY nextReviewAt ASC")
    .all(localUserId, today, "mastered") as unknown as KanaModeProgressRecord[];
  const mistakeRows = db
    .prepare("SELECT * FROM mistake_records WHERE userId = ? AND active = ? ORDER BY lastWrongAt DESC")
    .all(localUserId, 1) as unknown as MistakeRecord[];
  const pronunciationRows = db
    .prepare("SELECT * FROM pronunciation_progress WHERE userId = ? AND status = ? ORDER BY lastPracticedAt ASC")
    .all(localUserId, "needs_practice") as unknown as PronunciationProgressRecord[];

  const modeItems: ReviewViewItem[] = modeRows.map((item) => ({
    id: `mode-${item.itemId}-${item.mode}`,
    itemId: item.itemId,
    label: item.itemId,
    mode: item.mode,
    statusLabel: modeStatusLabel(item.mode),
    detail: `状态 ${item.status} / 对 ${item.correctCount} / 错 ${item.wrongCount} / 下次 ${item.nextReviewAt ?? "今天"}`,
  }));

  const mistakeItems: ReviewViewItem[] = mistakeRows.map((item) => ({
    id: `mistake-${item.itemId}-${item.mode}-${item.direction}`,
    itemId: item.itemId,
    label: item.itemId,
    mode: item.mode,
    statusLabel: modeStatusLabel(item.mode),
    detail: `错题 ${item.wrongCount} 次 / 最近错误 ${item.lastWrongAt ?? "今天"}`,
  }));

  const pronunciationItems: ReviewViewItem[] = pronunciationRows.map((item) => ({
    id: `pronunciation-${item.itemId}`,
    itemId: item.itemId,
    label: item.itemId,
    mode: "pronunciation",
    statusLabel: "发音不稳",
    detail: `发音：已练 ${item.practiceCount} 次 / 最近 ${item.lastPracticedAt}`,
  }));

  const groups: ReviewViewGroup[] = [
    { id: "recognition", title: "认读不稳", items: [...modeItems, ...mistakeItems].filter((item) => item.mode === "recognition") },
    { id: "listening", title: "听音不稳", items: [...modeItems, ...mistakeItems].filter((item) => item.mode === "listening") },
    { id: "kana_pair", title: "平片互认不稳", items: [...modeItems, ...mistakeItems].filter((item) => item.mode === "kana_pair") },
    { id: "pronunciation", title: "发音不稳", items: pronunciationItems },
  ].filter((group) => group.items.length > 0);

  return { groups, totalCount: groups.reduce((count, group) => count + group.items.length, 0) };
}

function modeStatusLabel(mode: string) {
  switch (mode) {
    case "recognition":
      return "认读";
    case "listening":
      return "听音";
    case "kana_pair":
      return "平片互认";
    default:
      return mode;
  }
}
```

- [ ] **Step 3: Update review page rendering**

Modify `app/review/page.tsx` so the body uses `data.totalCount` and groups:

```tsx
{data.totalCount === 0 ? (
  <div className="grid gap-3">
    <h2 className="text-2xl font-semibold text-stone-950">暂时没有待复习内容。</h2>
    <p className="max-w-[62ch] text-pretty leading-7 text-stone-600">
      完成五十音练习后，认读、听音、平片互认或发音的薄弱内容会出现在这里。
    </p>
    <a className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800" href="/today">
      开始今日学习
    </a>
  </div>
) : (
  <div className="grid gap-5">
    {data.groups.map((group) => (
      <section key={group.id} className="grid gap-2">
        <h2 className="text-xl font-semibold text-stone-950">{group.title}</h2>
        {group.items.map((item) => (
          <article key={item.id} className="grid gap-2 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto]">
            <strong className="text-stone-950">{item.label}</strong>
            <span className="text-sm text-stone-600">{item.statusLabel}</span>
            <small className="text-sm tabular-nums text-stone-500">{item.detail}</small>
          </article>
        ))}
      </section>
    ))}
  </div>
)}
```

- [ ] **Step 4: Update review tests if needed**

Keep `tests/learning/review.test.ts` focused on pure `applyAnswerResult` and `isDueForReview`; do not add SQLite view tests there. Existing tests should still pass.

- [ ] **Step 5: Checkpoint**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: all unit tests pass.

## Task 7: Upgrade Today Flow UI

**Files:**

- Modify: `components/learning/today-flow.tsx`
- Modify: `app/today/page.tsx`

- [ ] **Step 1: Update `TodayFlow` prop type**

Replace:

```ts
import type { DailyTask } from "@/lib/learning/types";
```

With:

```ts
import type { KanaDailyTask } from "@/lib/learning/types";
```

Replace component signature:

```ts
export function TodayFlow({ tasks }: { tasks: KanaDailyTask[] }) {
```

- [ ] **Step 2: Make each active task executable**

Inside the active task rendering block, after the description paragraph, add:

```tsx
<div className="mt-5 flex flex-wrap items-center gap-3">
  <a
    className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
    href={activeTask.href}
  >
    开始这个任务
  </a>
  <span className="text-sm text-stone-500">
    {activeTask.targetItemIds.length > 0 ? `目标 ${activeTask.targetItemIds.length} 个假名` : "根据当前进度自动安排"}
  </span>
</div>
```

- [ ] **Step 3: Show route summary in preview**

In the preview block, after the intro paragraph, add:

```tsx
<div className="mt-5 grid gap-2">
  {tasks.map((task) => (
    <article key={task.id} className="rounded-lg border border-stone-200 bg-stone-50 p-3">
      <strong className="text-stone-950">{task.title}</strong>
      <span className="ml-3 text-sm text-stone-500">{task.estimatedMinutes} 分钟</span>
    </article>
  ))}
</div>
```

- [ ] **Step 4: Check today page build**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: build succeeds or exposes type errors from `getDashboardData()` wiring. Fix those by ensuring `TodayFlow` receives `data.plan.tasks`.

## Task 8: Update Playwright E2E Coverage

**Files:**

- Modify: `e2e/nihongo-path.spec.ts`

- [ ] **Step 1: Update the today flow test**

Replace the current "today flow can move to summary" test with:

```ts
test("today flow shows executable kana foundation tasks", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByText("按步骤完成今天这一轮。")).toBeVisible();
  await expect(page.getByText("认读训练")).toBeVisible();
  await expect(page.getByText("听音辨假名")).toBeVisible();
  await expect(page.getByText("平片互认")).toBeVisible();
  await page.getByRole("button", { name: "继续" }).click();
  await expect(page.getByRole("link", { name: "开始这个任务" })).toBeVisible();
});
```

- [ ] **Step 2: Add mode switching test**

Append:

```ts
test("kana page supports recognition listening and kana pair modes", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {},
        getVoices: () => [{ lang: "ja-JP", name: "Mock Japanese" }],
        speak(utterance: SpeechSynthesisUtterance) {
          utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
          utterance.onend?.(new Event("end") as SpeechSynthesisEvent);
        },
      },
    });
  });

  await page.goto("/kana");
  await page.getByRole("button", { name: "认读" }).click();
  await expect(page.getByText("这个假名怎么读？")).toBeVisible();
  await page.getByRole("button", { name: "a", exact: true }).click();
  await expect(page.getByText(/答对了。|还差一点。/)).toBeVisible();

  await page.getByRole("button", { name: "听音" }).click();
  await expect(page.getByText("这个读音是哪一个假名？")).toBeVisible();
  await expect(page.getByRole("button", { name: /播放标准音/ })).toBeVisible();

  await page.getByRole("button", { name: "平片互认" }).click();
  await expect(page.getByText("这个平假名对应哪个片假名？")).toBeVisible();
  await page.getByRole("button", { name: "ア", exact: true }).click();
  await expect(page.getByText(/答对了。|还差一点。/)).toBeVisible();
});
```

- [ ] **Step 3: Update review expectations**

In the wrong-answer review test, keep the first half and update review assertions:

```ts
await page.goto("/review");
await expect(page.getByText("认读不稳")).toBeVisible();
const recognitionRow = page.getByRole("article").filter({ hasText: "认读" });
await expect(recognitionRow.getByText("kana-a")).toBeVisible();
```

- [ ] **Step 4: Run E2E**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run e2e
```

Expected: desktop and mobile existing checks pass. Pronunciation desktop-only test remains skipped outside the `chrome` project.

## Task 9: Final Verification and Browser Smoke Test

**Files:**

- No source files unless verification exposes defects.

- [ ] **Step 1: Run unit tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: all Vitest files pass.

- [ ] **Step 2: Run production build**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: Next.js build succeeds. The Node SQLite experimental warning is acceptable.

- [ ] **Step 3: Run Playwright**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run e2e
```

Expected: all configured Playwright tests pass, with only the intentional desktop-only pronunciation skip in non-desktop projects.

- [ ] **Step 4: Start local server**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run start
```

Expected: server listens on `http://127.0.0.1:3000`.

- [ ] **Step 5: Manual browser smoke test**

Open:

```text
http://127.0.0.1:3000/today
http://127.0.0.1:3000/kana
http://127.0.0.1:3000/review
```

Expected:

- `/today` shows a real route with recognition, listening, kana-pair, pronunciation, and quiz tasks.
- `/kana` can switch among four modes.
- `/review` groups weak items by type.

## Self-Review Notes

- Spec coverage: daily route, SRS, mode-level progress, listening, kana-pair, pronunciation, mistakes, review grouping, local SQLite, and local-user architecture are covered.
- Scope control: this plan does not implement login, mobile-specific redesign, automatic pronunciation scoring, real audio files, N5 lessons, or AI tutoring.
- Type consistency: `KanaTrainingMode`, `KanaPracticeMode`, `KanaPracticeDirection`, `KanaModeProgressRecord`, `MistakeRecord`, and `KanaDailyTask` are introduced in Task 1 and reused consistently.
- Persistence: all new tables include `userId` and use unique constraints compatible with future multi-user migration.
- Verification: unit tests, build, E2E, and manual browser smoke test are included.
