# V2 Phase 2 Daily Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a persisted daily learning session that can be created, resumed, answered through, retried after mistakes, and completed with a summary.

**Architecture:** Add Phase 2 tables through the existing migration runner, then create focused session repositories and pure learning modules. Next.js route handlers own validation and transactions; React components render the session surface and keep only transient input state.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, MySQL 8.4, mysql2, Vitest, Playwright-compatible browser smoke checks.

---

## File Structure

- Create `lib/db/migrations/20260610-daily-loop.ts`: Phase 2 schema for daily goals, study sessions, and session tasks.
- Modify `lib/db/migrations/index.ts`: register the Phase 2 migration after Phase 1.
- Modify `lib/learning/core-types.ts`: add session and feedback domain types.
- Create `lib/db/repositories/session-repository.ts`: map and persist daily goals, sessions, and tasks.
- Create `lib/learning/session-planner.ts`: build budgeted ordered tasks from Phase 1 content and learner state.
- Create `lib/learning/session-feedback.ts`: create deterministic correct/incorrect feedback from question payloads.
- Create `lib/learning/session-service.ts`: create/resume sessions, submit answers, insert delayed retries, complete sessions.
- Create route handlers under `app/api/session/*`: `today`, `goal`, `answer`, `complete`.
- Replace `components/learning/today-flow.tsx` with a real session UI, or keep the filename as a wrapper around the new client component.
- Create `components/learning/daily-goal-control.tsx`, `session-shell.tsx`, `session-question-card.tsx`, `answer-feedback.tsx`, and `session-summary.tsx`.
- Modify `app/page.tsx`, `components/dashboard/today-card.tsx`, and `app/today/page.tsx` to use the Phase 2 session APIs and UI.
- Add tests under `tests/db`, `tests/learning`, and `tests/api`.
- Create `scripts/verify-daily-loop.ts` and add `db:verify:daily-loop` to `package.json`.

## Task 1: Phase 2 Schema Migration

**Files:**

- Create: `lib/db/migrations/20260610-daily-loop.ts`
- Modify: `lib/db/migrations/index.ts`
- Test: `tests/db/daily-loop-migration-shape.test.ts`

- [ ] **Step 1: Write migration shape tests**

Create `tests/db/daily-loop-migration-shape.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { dailyLoopMigration } from "@/lib/db/migrations/20260610-daily-loop";
import { migrations } from "@/lib/db/migrations";

describe("daily loop migration", () => {
  it("registers after the learning core migration", () => {
    expect(migrations.map((migration) => migration.id)).toEqual([
      "20260605_learning_core",
      "20260610_daily_loop",
    ]);
  });

  it("creates the Phase 2 session tables and core uniqueness constraints", () => {
    const sql = dailyLoopMigration.statements.join("\n");

    expect(sql).toContain("CREATE TABLE IF NOT EXISTS daily_goals");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS study_sessions");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS session_tasks");
    expect(sql).toContain("UNIQUE KEY study_sessions_user_date_unique (userId, `date`)");
    expect(sql).toContain("UNIQUE KEY session_tasks_session_order_unique (sessionId, orderIndex)");
    expect(sql).toContain("KEY session_tasks_session_status_idx (sessionId, status, orderIndex)");
  });
});
```

- [ ] **Step 2: Run the failing migration test**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\db\daily-loop-migration-shape.test.ts
```

Expected: FAIL because `20260610-daily-loop` does not exist.

- [ ] **Step 3: Add the migration**

Create `lib/db/migrations/20260610-daily-loop.ts`:

```ts
export const dailyLoopMigration = {
  id: "20260610_daily_loop",
  statements: [
    `CREATE TABLE IF NOT EXISTS daily_goals (
      userId VARCHAR(191) PRIMARY KEY,
      targetMinutes INT NOT NULL,
      updatedAt DATETIME(3) NOT NULL,
      CONSTRAINT daily_goals_target_minutes_chk CHECK (targetMinutes IN (10, 15, 20))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS study_sessions (
      id VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      \`date\` VARCHAR(10) NOT NULL,
      status VARCHAR(32) NOT NULL,
      targetMinutes INT NOT NULL,
      startedAt DATETIME(3) NOT NULL,
      completedAt DATETIME(3),
      summaryJson JSON,
      UNIQUE KEY study_sessions_user_date_unique (userId, \`date\`),
      KEY study_sessions_user_status_idx (userId, status, \`date\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS session_tasks (
      id VARCHAR(191) PRIMARY KEY,
      sessionId VARCHAR(191) NOT NULL,
      userId VARCHAR(191) NOT NULL,
      orderIndex INT NOT NULL,
      segment VARCHAR(32) NOT NULL,
      status VARCHAR(32) NOT NULL,
      knowledgeItemId VARCHAR(191),
      questionTemplateId VARCHAR(191),
      questionType VARCHAR(64),
      promptJson JSON,
      answerJson JSON,
      sourceTaskId VARCHAR(191),
      availableAtOrder INT,
      resultJson JSON,
      completedAt DATETIME(3),
      UNIQUE KEY session_tasks_session_order_unique (sessionId, orderIndex),
      KEY session_tasks_session_status_idx (sessionId, status, orderIndex),
      KEY session_tasks_user_item_idx (userId, knowledgeItemId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;
```

- [ ] **Step 4: Register the migration**

Modify `lib/db/migrations/index.ts`:

```ts
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";
import { dailyLoopMigration } from "@/lib/db/migrations/20260610-daily-loop";

export const migrations: Migration[] = [learningCoreMigration, dailyLoopMigration];
```

- [ ] **Step 5: Run migration tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\db\daily-loop-migration-shape.test.ts tests\db\migration-runner.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add lib\db\migrations\20260610-daily-loop.ts lib\db\migrations\index.ts tests\db\daily-loop-migration-shape.test.ts
git commit -m "feat: add daily loop schema"
```

## Task 2: Session Domain Types and Goal Validation

**Files:**

- Modify: `lib/learning/core-types.ts`
- Create: `lib/learning/daily-goal.ts`
- Test: `tests/learning/daily-goal.test.ts`

- [ ] **Step 1: Write daily goal tests**

Create `tests/learning/daily-goal.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { coerceDailyGoalMinutes, isDailyGoalMinutes } from "@/lib/learning/daily-goal";

describe("daily goal validation", () => {
  it("accepts only the supported minute budgets", () => {
    expect(isDailyGoalMinutes(10)).toBe(true);
    expect(isDailyGoalMinutes(15)).toBe(true);
    expect(isDailyGoalMinutes(20)).toBe(true);
    expect(isDailyGoalMinutes(5)).toBe(false);
    expect(isDailyGoalMinutes("15")).toBe(false);
  });

  it("defaults invalid values to 15 minutes", () => {
    expect(coerceDailyGoalMinutes(10)).toBe(10);
    expect(coerceDailyGoalMinutes(20)).toBe(20);
    expect(coerceDailyGoalMinutes(30)).toBe(15);
    expect(coerceDailyGoalMinutes(undefined)).toBe(15);
  });
});
```

- [ ] **Step 2: Run failing tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\daily-goal.test.ts
```

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Add domain types**

Append to `lib/learning/core-types.ts`:

```ts
export type DailyGoalMinutes = 10 | 15 | 20;
export type StudySessionStatus = "active" | "completed" | "abandoned";
export type SessionTaskSegment = "warmup" | "lesson" | "reinforcement" | "retry" | "summary";
export type SessionTaskStatus = "pending" | "active" | "completed" | "skipped";

export interface DailyGoalRecord {
  userId: string;
  targetMinutes: DailyGoalMinutes;
  updatedAt: string;
}

export interface StudySessionRecord {
  id: string;
  userId: string;
  date: string;
  status: StudySessionStatus;
  targetMinutes: DailyGoalMinutes;
  startedAt: string;
  completedAt: string | null;
  summary: SessionSummaryRecord | null;
}

export interface SessionTaskRecord {
  id: string;
  sessionId: string;
  userId: string;
  orderIndex: number;
  segment: SessionTaskSegment;
  status: SessionTaskStatus;
  knowledgeItemId: string | null;
  questionTemplateId: string | null;
  questionType: QuestionType | null;
  prompt: Record<string, unknown> | null;
  answer: Record<string, unknown> | null;
  sourceTaskId: string | null;
  availableAtOrder: number | null;
  result: SessionTaskResult | null;
  completedAt: string | null;
}

export interface SessionTaskResult {
  idempotencyKey: string;
  isCorrect: boolean;
  feedback: AnswerFeedbackRecord;
}

export type AnswerFeedbackRecord =
  | { kind: "correct"; acceptedAnswer: unknown; message: string }
  | {
      kind: "incorrect";
      submittedAnswer: unknown;
      acceptedAnswer: unknown;
      message: string;
      willRetry: boolean;
    };

export interface SessionSummaryRecord {
  completedTaskCount: number;
  correctCount: number;
  incorrectCount: number;
  practicedItemIds: string[];
  weakItemIds: string[];
  retryTaskCount: number;
  nextAction: string;
}
```

- [ ] **Step 4: Add goal helper**

Create `lib/learning/daily-goal.ts`:

```ts
import type { DailyGoalMinutes } from "@/lib/learning/core-types";

export const defaultDailyGoalMinutes: DailyGoalMinutes = 15;
export const dailyGoalMinuteOptions = [10, 15, 20] as const;

export function isDailyGoalMinutes(value: unknown): value is DailyGoalMinutes {
  return value === 10 || value === 15 || value === 20;
}

export function coerceDailyGoalMinutes(value: unknown): DailyGoalMinutes {
  return isDailyGoalMinutes(value) ? value : defaultDailyGoalMinutes;
}
```

- [ ] **Step 5: Run tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\daily-goal.test.ts tests\learning\core-types.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add lib\learning\core-types.ts lib\learning\daily-goal.ts tests\learning\daily-goal.test.ts
git commit -m "feat: define daily loop domain types"
```

## Task 3: Session Repository

**Files:**

- Create: `lib/db/repositories/session-repository.ts`
- Test: `tests/db/session-repository.test.ts`

- [ ] **Step 1: Write repository mapper and SQL tests**

Create `tests/db/session-repository.test.ts` with tests for:

1. Mapping `daily_goals` rows into `DailyGoalRecord`.
2. Mapping `study_sessions` with nullable `summaryJson`.
3. Mapping `session_tasks` with nullable question fields and parsed `resultJson`.
4. SQL for `getTodaySession()` uses `userId` and `date`.
5. SQL for `listSessionTasks()` orders by `orderIndex ASC`.
6. `upsertDailyGoal()` writes valid target minutes.

Use the existing mock connection pattern from `tests/db/repository-mappers.test.ts`.

- [ ] **Step 2: Run failing repository tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\db\session-repository.test.ts
```

Expected: FAIL because the repository does not exist.

- [ ] **Step 3: Implement repository module**

Create `lib/db/repositories/session-repository.ts` with these exported functions:

```ts
export function mapDailyGoalRow(row: unknown): DailyGoalRecord;
export function mapStudySessionRow(row: unknown): StudySessionRecord;
export function mapSessionTaskRow(row: unknown): SessionTaskRecord;
export async function getDailyGoal(connection: PoolConnection, userId: string): Promise<DailyGoalRecord | undefined>;
export async function upsertDailyGoal(connection: PoolConnection, goal: DailyGoalRecord): Promise<void>;
export async function getTodaySession(connection: PoolConnection, userId: string, date: string): Promise<StudySessionRecord | undefined>;
export async function insertStudySession(connection: PoolConnection, session: StudySessionRecord): Promise<void>;
export async function updateStudySessionSummary(connection: PoolConnection, session: StudySessionRecord): Promise<void>;
export async function listSessionTasks(connection: PoolConnection, sessionId: string): Promise<SessionTaskRecord[]>;
export async function getSessionTask(connection: PoolConnection, taskId: string): Promise<SessionTaskRecord | undefined>;
export async function insertSessionTasks(connection: PoolConnection, tasks: SessionTaskRecord[]): Promise<void>;
export async function updateSessionTaskResult(connection: PoolConnection, task: SessionTaskRecord): Promise<void>;
```

Use the JSON parsing and date conversion style already used in `learning-repository.ts`.

- [ ] **Step 4: Run repository tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\db\session-repository.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add lib\db\repositories\session-repository.ts tests\db\session-repository.test.ts
git commit -m "feat: add session repository"
```

## Task 4: Daily Session Planner

**Files:**

- Create: `lib/learning/session-planner.ts`
- Test: `tests/learning/session-planner.test.ts`

- [ ] **Step 1: Write planner tests**

Create `tests/learning/session-planner.test.ts` covering:

1. 15 minute default plan contains warmup, lesson, reinforcement, and summary.
2. Due review items appear before lesson tasks.
3. Review-heavy input creates a review-only plan.
4. 10 minute plans contain fewer tasks than 20 minute plans.
5. Each planned question task has stable `knowledgeItemId`, `questionTemplateId`, `questionType`, `prompt`, and `answer`.

- [ ] **Step 2: Run failing planner tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-planner.test.ts
```

Expected: FAIL because the planner does not exist.

- [ ] **Step 3: Implement planner**

Create `lib/learning/session-planner.ts` with:

```ts
export interface PlanDailySessionInput {
  sessionId: string;
  userId: string;
  targetMinutes: DailyGoalMinutes;
  date: string;
  now: string;
  dueItemIds: string[];
  weakItemIds: string[];
  knowledgeItems: KnowledgeItemRecord[];
  questionTemplatesByItemId: Map<string, QuestionTemplateRecord[]>;
}

export function planDailySession(input: PlanDailySessionInput): SessionTaskRecord[];
```

Implementation rules:

1. Estimate 1 minute per question task.
2. Reserve one summary task.
3. Warmup uses due item ids first, then weak item ids.
4. Lesson uses active kana items missing from warmup.
5. Reinforcement uses alternate templates for focus items.
6. If warmup consumes the available question budget, omit lesson and reinforcement.
7. Always append one summary task.

- [ ] **Step 4: Run planner tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-planner.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add lib\learning\session-planner.ts tests\learning\session-planner.test.ts
git commit -m "feat: plan daily learning sessions"
```

## Task 5: Session Feedback and Retry Rules

**Files:**

- Create: `lib/learning/session-feedback.ts`
- Create: `lib/learning/session-retry.ts`
- Test: `tests/learning/session-feedback.test.ts`
- Test: `tests/learning/session-retry.test.ts`

- [ ] **Step 1: Write feedback tests**

Create tests for:

1. Correct feedback includes `kind: "correct"` and the first accepted answer.
2. Incorrect feedback includes submitted answer, accepted answer, and `willRetry`.
3. Missing accepted answer falls back to `null` instead of throwing.

- [ ] **Step 2: Write retry tests**

Create tests for:

1. Incorrect typed recall can retry as `audio_choice` or `kana_pair`.
2. Retry order is at least 3 positions after source task when enough tasks remain.
3. If no alternate question type exists, retry insertion returns the unchanged task list.
4. Retry task has `segment: "retry"` and `sourceTaskId`.

- [ ] **Step 3: Run failing tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-feedback.test.ts tests\learning\session-retry.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement feedback**

Create `lib/learning/session-feedback.ts`:

```ts
export function firstAcceptedAnswer(answer: Record<string, unknown> | null): unknown {
  const accepted = answer?.accepted;
  return Array.isArray(accepted) && accepted.length > 0 ? accepted[0] : null;
}

export function createAnswerFeedback(input: {
  isCorrect: boolean;
  submittedAnswer: unknown;
  answer: Record<string, unknown> | null;
  willRetry: boolean;
}): AnswerFeedbackRecord {
  const acceptedAnswer = firstAcceptedAnswer(input.answer);

  if (input.isCorrect) {
    return { kind: "correct", acceptedAnswer, message: "回答正确。" };
  }

  return {
    kind: "incorrect",
    submittedAnswer: input.submittedAnswer,
    acceptedAnswer,
    message: "先记住正确答案，稍后会换一种形式再练一次。",
    willRetry: input.willRetry,
  };
}
```

- [ ] **Step 5: Implement retry insertion**

Create `lib/learning/session-retry.ts` with:

```ts
export function insertDelayedRetry(input: {
  tasks: SessionTaskRecord[];
  sourceTask: SessionTaskRecord;
  alternateTemplates: QuestionTemplateRecord[];
  now: string;
}): { tasks: SessionTaskRecord[]; retryTask: SessionTaskRecord | null };
```

Select the first active template with a different `questionType`. Insert it at `sourceTask.orderIndex + 3` when possible, otherwise before the summary task. Re-number order indexes after insertion.

- [ ] **Step 6: Run tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-feedback.test.ts tests\learning\session-retry.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add lib\learning\session-feedback.ts lib\learning\session-retry.ts tests\learning\session-feedback.test.ts tests\learning\session-retry.test.ts
git commit -m "feat: add session feedback and delayed retry"
```

## Task 6: Session Service

**Files:**

- Create: `lib/learning/session-service.ts`
- Test: `tests/learning/session-service.test.ts`

- [ ] **Step 1: Write service tests with fake repositories**

Cover:

1. `getOrCreateTodaySession()` returns an existing active session without rebuilding tasks.
2. New sessions persist a session and planned tasks.
3. `submitSessionAnswer()` calls `submitAnswer()` and completes the task.
4. Duplicate idempotency key returns stored task result.
5. Incorrect answer inserts a delayed retry when an alternate template exists.
6. `completeSession()` creates a summary and marks the session completed once.

- [ ] **Step 2: Run failing service tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-service.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement service**

Create `lib/learning/session-service.ts` with production exports:

```ts
export async function getOrCreateTodaySession(input: {
  userId: string;
  date?: string;
}): Promise<{ session: StudySessionRecord; tasks: SessionTaskRecord[] }>;

export async function updateDailyGoal(input: {
  userId: string;
  targetMinutes: unknown;
}): Promise<DailyGoalRecord>;

export async function submitSessionAnswer(input: {
  userId: string;
  sessionId: string;
  taskId: string;
  idempotencyKey: string;
  submittedAnswer: unknown;
  responseTimeMs: number;
}): Promise<{
  task: SessionTaskRecord;
  feedback: AnswerFeedbackRecord;
  nextTask: SessionTaskRecord | null;
  completed: boolean;
}>;

export async function completeSession(input: {
  userId: string;
  sessionId: string;
}): Promise<{ session: StudySessionRecord; summary: SessionSummaryRecord }>;
```

Keep the service transactional through `withTransaction()` for answer submission and completion.

- [ ] **Step 4: Run service tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\session-service.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add lib\learning\session-service.ts tests\learning\session-service.test.ts
git commit -m "feat: orchestrate daily sessions"
```

## Task 7: Session API Routes

**Files:**

- Create: `app/api/session/today/route.ts`
- Create: `app/api/session/goal/route.ts`
- Create: `app/api/session/answer/route.ts`
- Create: `app/api/session/complete/route.ts`
- Test: `tests/api/session-routes.test.ts`

- [ ] **Step 1: Write route tests**

Mock `session-service.ts` and verify:

1. `GET /api/session/today` returns session and tasks.
2. `POST /api/session/goal` validates target minutes through the service.
3. `POST /api/session/answer` requires `Idempotency-Key`.
4. `POST /api/session/answer` returns feedback and next task.
5. `POST /api/session/complete` returns summary.

- [ ] **Step 2: Run failing route tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\api\session-routes.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement routes**

Use `local-user` in all routes. Return JSON errors with status 400 for missing required payload fields and status 500 for unexpected service failures.

`POST /api/session/answer` must require:

```ts
{
  "sessionId": "session-id",
  "taskId": "task-id",
  "submittedAnswer": "a",
  "responseTimeMs": 1200
}
```

and the `Idempotency-Key` header.

- [ ] **Step 4: Run route tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\api\session-routes.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add app\api\session tests\api\session-routes.test.ts
git commit -m "feat: add daily session APIs"
```

## Task 8: Daily Session UI

**Files:**

- Modify: `app\today\page.tsx`
- Modify: `components\learning\today-flow.tsx`
- Create: `components\learning\daily-goal-control.tsx`
- Create: `components\learning\session-shell.tsx`
- Create: `components\learning\session-question-card.tsx`
- Create: `components\learning\answer-feedback.tsx`
- Create: `components\learning\session-summary.tsx`
- Modify: `app\page.tsx`
- Modify: `components\dashboard\today-card.tsx`

- [ ] **Step 1: Add client session shell**

Replace the static stepper with a client component that:

1. Fetches `/api/session/today` on mount.
2. Displays the current task.
3. Submits answers to `/api/session/answer` with `crypto.randomUUID()` idempotency keys.
4. Renders feedback.
5. Moves to the returned next task.
6. Calls `/api/session/complete` when the only remaining task is summary or no task remains.

- [ ] **Step 2: Add goal control**

`DailyGoalControl` should render three segmented buttons for 10, 15, and 20 minutes. It posts to `/api/session/goal` and refreshes the current session state after success.

- [ ] **Step 3: Add question card**

`SessionQuestionCard` should support typed text input first. For `audio_choice` and `kana_pair`, it may still render a typed answer field in Phase 2 if choices are not yet modeled; correctness is evaluated by accepted answers.

- [ ] **Step 4: Add feedback and summary components**

Render compact correct feedback and fuller incorrect feedback with the delayed retry note.

- [ ] **Step 5: Update home entry**

Update the home page card text and primary link so the first visible action is starting or resuming today's session.

- [ ] **Step 6: Run UI build checks**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\typescript\bin\tsc --noEmit
$env:Path = 'E:\env\nodejs;' + $env:Path
& 'E:\env\nodejs\node.exe' node_modules\next\dist\bin\next build
```

Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add app\today\page.tsx app\page.tsx components\dashboard\today-card.tsx components\learning
git commit -m "feat: build daily session UI"
```

## Task 9: End-to-End Verification

**Files:**

- Create: `scripts/verify-daily-loop.ts`
- Modify: `package.json`
- Test: full local suite and browser smoke.

- [ ] **Step 1: Add verification script**

Create `scripts/verify-daily-loop.ts`. It must:

1. Load `.env.local` using `loadLocalEnv()`.
2. Initialize the database with `getDb()`.
3. Create or resume today's session for `verify-daily-loop-user`.
4. Assert the session has pending tasks.
5. Submit one correct answer with a fixed idempotency key.
6. Submit one incorrect answer with a fixed idempotency key.
7. Assert a retry task exists for the incorrect item when an alternate template exists.
8. Complete the session.
9. Print summary JSON.
10. Close the pool.

- [ ] **Step 2: Add npm script**

Modify `package.json`:

```json
"db:verify:daily-loop": "\"E:\\env\\nodejs\\node.exe\" node_modules/tsx/dist/cli.mjs scripts/verify-daily-loop.ts"
```

- [ ] **Step 3: Run full checks**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run
& 'E:\env\nodejs\node.exe' node_modules\typescript\bin\tsc --noEmit
& 'E:\env\nodejs\npm.cmd' run db:verify
& 'E:\env\nodejs\npm.cmd' run db:verify:daily-loop
$env:Path = 'E:\env\nodejs;' + $env:Path
& 'E:\env\nodejs\node.exe' node_modules\next\dist\bin\next build
```

Expected: all pass.

- [ ] **Step 4: Browser smoke**

Start the app with:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\next\dist\bin\next dev -p 3000
```

Verify in the browser:

1. `/` loads and points to today's learning.
2. `/today` creates or resumes a session.
3. Goal switching between 10, 15, and 20 works.
4. A correct answer shows correct feedback.
5. An incorrect answer shows delayed retry feedback.
6. Refreshing `/today` resumes the same session.
7. Completing the session shows summary.
8. Existing `/kana` still loads.

- [ ] **Step 5: Commit**

```powershell
git add package.json scripts\verify-daily-loop.ts
git commit -m "test: verify daily loop end to end"
```

## Phase 2 Completion Checklist

- [ ] Daily loop schema migration is idempotent.
- [ ] Daily goal supports 10, 15, and 20 minute budgets.
- [ ] Today's session creates and resumes from MySQL.
- [ ] Planner schedules review before lesson and reinforcement.
- [ ] Review-heavy state can create a review-only session.
- [ ] Answer submission uses Phase 1 `submitAnswer()`.
- [ ] Duplicate answer submissions do not duplicate task completion or retries.
- [ ] Incorrect answers can schedule transformed delayed retries.
- [ ] `/today` can complete a session and show a summary.
- [ ] Existing kana pages and APIs remain usable.
- [ ] Unit tests, TypeScript, MySQL verification, production build, and browser smoke checks pass.
