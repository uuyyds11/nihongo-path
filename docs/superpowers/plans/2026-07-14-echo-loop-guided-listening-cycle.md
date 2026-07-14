# Eight-Stage Guided Listening Cycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn each existing N5–N1 listening item into a resumable listen-to-speak loop with initial learning plus same-day, D1, D2, D4, D7, D14, and D28 reviews.

**Architecture:** Extend the existing `listening_progress` row with current loop state, keep immutable stage-completion history in a small companion table, and add a pure schedule module plus a transactional orchestration service. Reuse the existing listening and output APIs for evidence; the new loop API only controls phase transitions and scheduling.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, MySQL 8, Vitest, Testing Library, Playwright, Tailwind CSS 4.

---

## File map

**Create**

- `lib/listening/loop-schedule.ts` — pure eight-stage schedule and phase-sequence rules.
- `lib/listening/loop-service.ts` — transactional state transitions and priority query.
- `lib/db/migrations/20260714-listening-loop.ts` — progress columns, history table, and idempotency table.
- `app/api/listening/[knowledgeItemId]/loop/route.ts` — loop write API.
- `app/api/listening/priority/route.ts` — current/due material read API.
- `components/listening/listening-loop-stepper.tsx` — stage and phase orientation.
- `components/listening/blind-listening-step.tsx` — blind listen and difficulty rating.
- `components/listening/intensive-listening-step.tsx` — sentence resume, transcript, and dictation.
- `components/listening/retelling-step.tsx` — embedded existing output task.
- `components/listening/priority-listening-card.tsx` — today-page resume card.
- `tests/listening/loop-schedule.test.ts` — schedule and sequence tests.
- `tests/listening/loop-service.test.ts` — orchestration tests.
- `tests/db/listening-loop-migration-shape.test.ts` — migration contract.
- `tests/components/priority-listening-card.test.tsx` — today-page priority task rendering.

**Modify**

- `lib/listening/types.ts` — loop types and workspace relationship.
- `lib/listening/catalog.ts` — lookup retelling task by listening source.
- `lib/listening/service.ts` — include loop state and retelling task in workspace data.
- `lib/db/repositories/listening-repository.ts` — map, persist, lock, and query loop state.
- `lib/db/migrations/index.ts` — register migration.
- `components/listening/listening-workspace.tsx` — render one active phase.
- `components/listening/shadowing-panel.tsx` — expose completion callback without changing evidence semantics.
- `components/output/output-prompt-card.tsx` — support review-stage hint policy.
- `components/output/output-submission-panel.tsx` — expose successful submission callback.
- `components/output/output-self-rating.tsx` — expose completed self-rating callback.
- `components/learning/today-flow.tsx` — load and show priority listening material before questions.
- `lib/app-data.ts` and `lib/learning/daily-plan.ts` — prepend priority material to dashboard plan.
- Existing listening service, API, repository, component, and daily-plan tests.

## Task 1: Define the eight-stage schedule

**Files:**
- Create: `tests/listening/loop-schedule.test.ts`
- Create: `lib/listening/loop-schedule.ts`
- Modify: `lib/listening/types.ts`

- [ ] **Step 1: Write the failing schedule tests**

```ts
import { describe, expect, it } from "vitest";
import { completeLoopStage, phasesForStage } from "@/lib/listening/loop-schedule";

describe("listening loop schedule", () => {
  it("moves through all eight stages with the specified gaps", () => {
    const completedAt = new Date("2026-07-14T08:00:00.000Z");
    expect(completeLoopStage("initial", completedAt)).toEqual({
      nextStage: "same_day",
      nextReviewAt: "2026-07-14T12:00:00.000Z",
    });
    expect(completeLoopStage("same_day", completedAt).nextReviewAt).toBe(
      "2026-07-15T04:00:00.000Z",
    );
    expect(completeLoopStage("day_28", completedAt)).toEqual({
      nextStage: null,
      nextReviewAt: null,
    });
  });

  it("uses intensive listening only during initial learning", () => {
    expect(phasesForStage("initial")).toEqual([
      "blind_listening",
      "intensive_listening",
      "shadowing",
      "retelling",
    ]);
    expect(phasesForStage("day_7")).toEqual([
      "blind_listening",
      "shadowing",
      "retelling",
    ]);
  });
});
```

- [ ] **Step 2: Run the test and verify the missing-module failure**

Run: `npm test -- tests/listening/loop-schedule.test.ts`  
Expected: FAIL because `@/lib/listening/loop-schedule` does not exist.

- [ ] **Step 3: Add the loop types and pure schedule**

```ts
export type ListeningLoopStage =
  | "initial" | "same_day" | "day_1" | "day_2"
  | "day_4" | "day_7" | "day_14" | "day_28";
export type ListeningLoopPhase =
  | "blind_listening" | "intensive_listening" | "shadowing" | "retelling";
export type ListeningLoopStatus = "not_started" | "in_progress" | "scheduled" | "passed";
export type ListeningDifficultyRating = "easy" | "suitable" | "hard";
```

```ts
const transitions = {
  initial: ["same_day", 4 * 60 * 60 * 1000],
  same_day: ["day_1", 20 * 60 * 60 * 1000],
  day_1: ["day_2", 24 * 60 * 60 * 1000],
  day_2: ["day_4", 2 * 24 * 60 * 60 * 1000],
  day_4: ["day_7", 3 * 24 * 60 * 60 * 1000],
  day_7: ["day_14", 7 * 24 * 60 * 60 * 1000],
  day_14: ["day_28", 14 * 24 * 60 * 60 * 1000],
  day_28: [null, 0],
} as const;

export function phasesForStage(stage: ListeningLoopStage): ListeningLoopPhase[] {
  return stage === "initial"
    ? ["blind_listening", "intensive_listening", "shadowing", "retelling"]
    : ["blind_listening", "shadowing", "retelling"];
}

export function completeLoopStage(stage: ListeningLoopStage, completedAt: Date) {
  const [nextStage, delay] = transitions[stage];
  return {
    nextStage,
    nextReviewAt: nextStage
      ? new Date(completedAt.getTime() + delay).toISOString()
      : null,
  };
}
```

- [ ] **Step 4: Run the schedule tests**

Run: `npm test -- tests/listening/loop-schedule.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit Task 1**

```powershell
git add lib/listening/types.ts lib/listening/loop-schedule.ts tests/listening/loop-schedule.test.ts
git commit -m "feat: add eight-stage listening schedule"
```

## Task 2: Persist loop state and completion history

**Files:**
- Create: `lib/db/migrations/20260714-listening-loop.ts`
- Create: `tests/db/listening-loop-migration-shape.test.ts`
- Modify: `lib/db/migrations/index.ts`
- Modify: `lib/db/repositories/listening-repository.ts`
- Modify: `tests/db/repository-mappers.test.ts`

- [ ] **Step 1: Write failing migration and mapper tests**

```ts
import { describe, expect, it } from "vitest";
import { listeningLoopMigration } from "@/lib/db/migrations/20260714-listening-loop";

describe("listening loop migration", () => {
  it("adds resumable loop state and immutable completion history", () => {
    const sql = listeningLoopMigration.statements.join("\n");
    expect(sql).toContain("ADD COLUMN loopStatus");
    expect(sql).toContain("ADD COLUMN nextLoopReviewAt");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS listening_loop_stage_completions");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS listening_loop_event_keys");
  });
});
```

Extend the existing mapper fixture and assert:

```ts
expect(mapListeningProgressRow(row)).toMatchObject({
  loopStatus: "scheduled",
  loopStage: "day_2",
  loopPhase: "blind_listening",
  currentSentenceIndex: 1,
  nextLoopReviewAt: "2026-07-16T08:00:00.000Z",
});
```

- [ ] **Step 2: Run focused DB tests and verify failure**

Run: `npm test -- tests/db/listening-loop-migration-shape.test.ts tests/db/repository-mappers.test.ts`  
Expected: FAIL because the migration and mapped fields do not exist.

- [ ] **Step 3: Add the migration and register it last**

```ts
export const listeningLoopMigration = {
  id: "20260714_listening_loop",
  statements: [
    `ALTER TABLE listening_progress
      ADD COLUMN loopStatus VARCHAR(32) NOT NULL DEFAULT 'not_started',
      ADD COLUMN loopStage VARCHAR(32) NOT NULL DEFAULT 'initial',
      ADD COLUMN loopPhase VARCHAR(32) NOT NULL DEFAULT 'blind_listening',
      ADD COLUMN currentSentenceIndex INT NOT NULL DEFAULT 0,
      ADD COLUMN difficultyRating VARCHAR(16),
      ADD COLUMN loopCycle INT NOT NULL DEFAULT 1,
      ADD COLUMN loopStageStartedAt DATETIME(3),
      ADD COLUMN nextLoopReviewAt DATETIME(3),
      ADD COLUMN loopCompletedAt DATETIME(3),
      ADD KEY listening_progress_loop_priority_idx
        (userId, loopStatus, nextLoopReviewAt)`,
    `CREATE TABLE IF NOT EXISTS listening_loop_stage_completions (
      id BIGINT NOT NULL AUTO_INCREMENT,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      loopCycle INT NOT NULL,
      loopStage VARCHAR(32) NOT NULL,
      completedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY listening_loop_stage_unique
        (userId, knowledgeItemId, loopCycle, loopStage)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS listening_loop_event_keys (
      idempotencyKey VARCHAR(191) PRIMARY KEY,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      action VARCHAR(32) NOT NULL,
      occurredAt DATETIME(3) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;
```

- [ ] **Step 4: Extend the repository with focused loop operations**

Add typed operations with SQL matching the existing repository style:

```ts
export async function getListeningProgressForUpdate(connection, userId, knowledgeItemId) {
  const [rows] = await connection.execute(
    `${selectProgressSql()} WHERE userId = ? AND knowledgeItemId = ? FOR UPDATE`,
    [userId, knowledgeItemId],
  );
  return rows[0] ? mapListeningProgressRow(rows[0]) : undefined;
}

export async function listPriorityListeningProgress(connection, userId, now) {
  const [rows] = await connection.execute(
    `${selectProgressSql()} WHERE userId = ? AND (
       loopStatus = 'in_progress' OR
       (loopStatus = 'scheduled' AND nextLoopReviewAt <= ?)
     ) ORDER BY CASE WHEN loopStatus = 'in_progress' THEN 0 ELSE 1 END,
       nextLoopReviewAt ASC LIMIT 1`,
    [userId, new Date(now)],
  );
  return rows[0] ? mapListeningProgressRow(rows[0]) : undefined;
}
```

Include `claimListeningLoopEvent`, `saveListeningLoopProgress`, and `insertLoopStageCompletion`; all date parameters use `Date` as in the existing repository.

- [ ] **Step 5: Run DB tests**

Run: `npm test -- tests/db/listening-loop-migration-shape.test.ts tests/db/repository-mappers.test.ts tests/db/listening-migration-shape.test.ts`  
Expected: PASS.

- [ ] **Step 6: Commit Task 2**

```powershell
git add lib/db/migrations lib/db/repositories/listening-repository.ts tests/db
git commit -m "feat: persist listening loop progress"
```

## Task 3: Implement transactional loop orchestration

**Files:**
- Create: `tests/listening/loop-service.test.ts`
- Create: `lib/listening/loop-service.ts`
- Modify: `lib/output/catalog.ts`

- [ ] **Step 1: Write failing orchestration tests**

Cover these exact behaviors:

```ts
it("starts initial learning at blind listening", async () => {
  const result = await service.applyAction({
    userId: "local-user", knowledgeItemId: "listening-test",
    action: "start_stage", idempotencyKey: "loop-1",
  });
  expect(result.progress).toMatchObject({
    loopStatus: "in_progress", loopStage: "initial", loopPhase: "blind_listening",
  });
});

it("completes initial retelling and schedules same-day review four hours later", async () => {
  const result = await service.applyAction({
    userId: "local-user", knowledgeItemId: "listening-test",
    action: "advance_phase", idempotencyKey: "loop-2",
  });
  expect(result.progress).toMatchObject({
    loopStatus: "scheduled", loopStage: "same_day",
    nextLoopReviewAt: "2026-07-14T12:00:00.000Z",
  });
});

it("passes after day 28 without another due date", async () => {
  expect(result.progress).toMatchObject({ loopStatus: "passed", nextLoopReviewAt: null });
});

it("rejects a scheduled stage before its due time", async () => {
  await expect(service.applyAction(input)).rejects.toMatchObject({ status: 409 });
});
```

Also test duplicate idempotency, out-of-range sentence index, and priority ordering.

- [ ] **Step 2: Run the tests and verify failure**

Run: `npm test -- tests/listening/loop-service.test.ts`  
Expected: FAIL because the service does not exist.

- [ ] **Step 3: Add listening-source retell lookup**

```ts
export function getRetellTaskForListeningSource(sourceId: string): OutputTask | undefined {
  return outputCatalog.find(
    (task) => task.taskType === "retell" &&
      task.sourceType === "curriculum_listening" && task.sourceId === sourceId,
  );
}
```

- [ ] **Step 4: Implement the loop service with adjacent transitions**

Use a dependency-injected `createListeningLoopServiceForTests` matching existing service style. The central transition remains small:

```ts
function advance(progress: ListeningProgressRecord, now: Date): ListeningProgressRecord {
  const phases = phasesForStage(progress.loopStage);
  const index = phases.indexOf(progress.loopPhase);
  if (index < 0) throw conflict("当前训练步骤无效，请刷新后重试。");
  const nextPhase = phases[index + 1];
  if (nextPhase) return { ...progress, loopPhase: nextPhase, updatedAt: now.toISOString() };

  const scheduled = completeLoopStage(progress.loopStage, now);
  return scheduled.nextStage
    ? {
        ...progress,
        loopStatus: "scheduled",
        loopStage: scheduled.nextStage,
        loopPhase: phasesForStage(scheduled.nextStage)[0],
        currentSentenceIndex: 0,
        nextLoopReviewAt: scheduled.nextReviewAt,
        updatedAt: now.toISOString(),
      }
    : {
        ...progress,
        loopStatus: "passed",
        nextLoopReviewAt: null,
        loopCompletedAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
}
```

The transaction order is: claim idempotency key → lock progress row → validate action → insert completion history if the current phase was final → save progress → return mapped state.

- [ ] **Step 5: Run loop service tests**

Run: `npm test -- tests/listening/loop-service.test.ts tests/listening/loop-schedule.test.ts`  
Expected: PASS.

- [ ] **Step 6: Commit Task 3**

```powershell
git add lib/listening/loop-service.ts lib/output/catalog.ts tests/listening/loop-service.test.ts
git commit -m "feat: orchestrate listening loop stages"
```

## Task 4: Expose loop and priority APIs

**Files:**
- Create: `app/api/listening/[knowledgeItemId]/loop/route.ts`
- Create: `app/api/listening/priority/route.ts`
- Modify: `tests/api/listening-routes.test.ts`

- [ ] **Step 1: Add failing route tests**

```ts
it("advances a loop action with an idempotency key", async () => {
  mocks.applyListeningLoopAction.mockResolvedValue({ duplicate: false, progress: { loopPhase: "shadowing" } });
  const route = await import("@/app/api/listening/[knowledgeItemId]/loop/route");
  const response = await route.POST(postRequest(
    `/api/listening/${knownId}/loop`, { action: "advance_phase" }, "loop-1",
  ), { params: Promise.resolve({ knowledgeItemId: knownId }) });
  expect(response.status).toBe(200);
});

it("returns 409 for a premature scheduled review", async () => {
  mocks.applyListeningLoopAction.mockRejectedValue({
    status: 409, message: "本阶段尚未到期。", dueAt: "2026-07-15T08:00:00.000Z",
  });
  expect(response.status).toBe(409);
});
```

Also cover missing key, unknown material, invalid action, and priority GET.

- [ ] **Step 2: Run route tests and verify failure**

Run: `npm test -- tests/api/listening-routes.test.ts`  
Expected: FAIL because the new routes and mocks do not exist.

- [ ] **Step 3: Implement the routes**

```ts
export async function POST(request: Request, { params }) {
  const { knowledgeItemId } = await params;
  if (!getListeningTrack(knowledgeItemId))
    return NextResponse.json({ error: "听力材料不存在。" }, { status: 404 });
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey)
    return NextResponse.json({ error: "Idempotency-Key is required." }, { status: 400 });
  try {
    const payload = await request.json();
    return NextResponse.json(await applyListeningLoopAction({
      knowledgeItemId, action: payload.action,
      value: payload.value, idempotencyKey,
    }));
  } catch (error) {
    const status = loopErrorStatus(error);
    return NextResponse.json({ error: loopErrorMessage(error), dueAt: loopErrorDueAt(error) }, { status });
  }
}
```

- [ ] **Step 4: Run API tests**

Run: `npm test -- tests/api/listening-routes.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit Task 4**

```powershell
git add app/api/listening tests/api/listening-routes.test.ts
git commit -m "feat: expose listening loop APIs"
```

## Task 5: Return a loop-ready workspace

**Files:**
- Modify: `lib/listening/service.ts`
- Modify: `lib/listening/types.ts`
- Modify: `tests/listening/service.test.ts`

- [ ] **Step 1: Add a failing workspace composition test**

```ts
it("returns loop state and the retelling task for a listening source", async () => {
  const result = await service.getWorkspace({ userId: "local-user", knowledgeItemId: track.knowledgeItemId });
  expect(result).toMatchObject({
    loop: { status: "not_started", stage: "initial", phase: "blind_listening" },
    retellingTask: { sourceId: track.knowledgeItemId, taskType: "retell" },
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run: `npm test -- tests/listening/service.test.ts`  
Expected: FAIL because workspace data lacks `loop` and `retellingTask`.

- [ ] **Step 3: Compose the workspace without duplicating service logic**

`getListeningWorkspace` loads the existing track/progress, derives the public loop view from progress, and attaches `getRetellTaskForListeningSource(knowledgeItemId)`. Return `undefined` when the track is absent; throw the Chinese configuration error only when a real listening track lacks a retell task.

```ts
const retellingTask = dependencies.getRetellTaskForListeningSource(track.knowledgeItemId);
if (!retellingTask) throw new Error("该听力材料缺少关联复述任务。");
return {
  ...track,
  progress,
  loop: toListeningLoopView(progress, dependencies.now()),
  retellingTask,
  nextTrackId: dependencies.catalog[index + 1]?.knowledgeItemId ?? null,
};
```

- [ ] **Step 4: Run listening service tests**

Run: `npm test -- tests/listening/service.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit Task 5**

```powershell
git add lib/listening tests/listening/service.test.ts
git commit -m "feat: compose guided listening workspace"
```

## Task 6: Replace the four-card page with a focused phase workspace

**Files:**
- Create: `components/listening/listening-loop-stepper.tsx`
- Create: `components/listening/blind-listening-step.tsx`
- Create: `components/listening/intensive-listening-step.tsx`
- Create: `components/listening/retelling-step.tsx`
- Modify: `components/listening/listening-workspace.tsx`
- Modify: `components/listening/shadowing-panel.tsx`
- Modify: `components/output/output-prompt-card.tsx`
- Modify: `components/output/output-submission-panel.tsx`
- Modify: `components/output/output-self-rating.tsx`
- Modify: `tests/components/listening-workspace.test.tsx`

- [ ] **Step 1: Rewrite the component test around one active phase**

```tsx
it("shows only the current blind-listening phase", () => {
  render(<ListeningWorkspace initialData={dataWithBlindPhase} />);
  expect(screen.getByRole("heading", { name: "先完整听一遍" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: /逐句精听/ })).toBeNull();
  expect(screen.getByText("第 1 阶 · 初学")).toBeTruthy();
});

it("restores the saved sentence during intensive listening", () => {
  render(<ListeningWorkspace initialData={dataWithSentenceIndexOne} />);
  expect(screen.getByText("学校へ行きます。")).toBeTruthy();
});

it("skips intensive listening on day-seven review", () => {
  render(<ListeningWorkspace initialData={dataWithDaySevenBlindPhase} />);
  expect(screen.getByText("第 6 阶 · D7")).toBeTruthy();
  expect(screen.queryByText("逐句精听")).toBeNull();
});
```

- [ ] **Step 2: Run the component test and verify failure**

Run: `npm test -- tests/components/listening-workspace.test.tsx`  
Expected: FAIL because the old page renders all four cards.

- [ ] **Step 3: Build the stepper and focused step components**

`ListeningWorkspace` owns only orchestration state and API calls:

```tsx
const [workspace, setWorkspace] = useState(initialData);
const loop = workspace.loop;

async function applyLoopAction(action: ListeningLoopAction, value?: unknown) {
  const response = await fetch(`/api/listening/${workspace.knowledgeItemId}/loop`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ action, value }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? "训练进度保存失败。");
  setWorkspace((current) => ({ ...current, progress: payload.progress, loop: payload.loop }));
}
```

Render one component using an exhaustive switch. Add concise Chinese comments only where the stage/phase distinction is not obvious. Reuse the current Tailwind palette and preserve 44px controls and focus states.

- [ ] **Step 4: Add review-stage support policy to retelling**

```ts
export function retellingSupportForStage(stage: ListeningLoopStage) {
  if (stage === "same_day" || stage === "day_1")
    return { showKeywords: true, allowKeywordReveal: true, sampleAfterSubmit: false };
  if (stage === "day_2" || stage === "day_4")
    return { showKeywords: false, allowKeywordReveal: true, sampleAfterSubmit: false };
  return { showKeywords: false, allowKeywordReveal: false, sampleAfterSubmit: true };
}
```

The existing output page keeps its current behavior; new props are optional and only the embedded retelling step supplies the stricter policy.

- [ ] **Step 5: Run component and output tests**

Run: `npm test -- tests/components/listening-workspace.test.tsx tests/components/output-workspace.test.tsx`  
Expected: PASS.

- [ ] **Step 6: Commit Task 6**

```powershell
git add components/listening components/output tests/components
git commit -m "feat: guide listening one phase at a time"
```

## Task 7: Put active and due materials first in today learning

**Files:**
- Create: `components/listening/priority-listening-card.tsx`
- Modify: `components/learning/today-flow.tsx`
- Modify: `lib/app-data.ts`
- Modify: `lib/learning/daily-plan.ts`
- Modify: `tests/learning/daily-plan.test.ts`
- Create: `tests/components/priority-listening-card.test.tsx`

- [ ] **Step 1: Write failing priority-plan tests**

```ts
it("prepends an active listening loop before ordinary review", () => {
  const plan = buildDailyPlan({
    stageCode: "n5", completedKanaCount: 71, dueReviewCount: 3,
    priorityListening: {
      knowledgeItemId: "listening-test", title: "早晨的行动",
      stageLabel: "D4", phaseLabel: "跟读",
    },
  });
  expect(plan.tasks[0]).toMatchObject({
    id: "listening-loop-listening-test",
    href: "/listening/listening-test",
  });
});
```

- [ ] **Step 2: Run focused tests and verify failure**

Run: `npm test -- tests/learning/daily-plan.test.ts`  
Expected: FAIL because `priorityListening` is not accepted.

- [ ] **Step 3: Prepend one priority task without changing ordinary task order**

Build the existing task array unchanged, then prepend exactly one material task when present. `getDashboardData` obtains it through the loop priority query. Do not refactor unrelated route calculations.

```ts
const priorityTask = input.priorityListening
  ? task({
      id: `listening-loop-${input.priorityListening.knowledgeItemId}`,
      title: `继续 ${input.priorityListening.title}`,
      description: `${input.priorityListening.stageLabel} · ${input.priorityListening.phaseLabel}`,
      taskType: "practice",
      estimatedMinutes: 8,
      href: `/listening/${input.priorityListening.knowledgeItemId}`,
      mode: "summary",
      status: "pending",
      targetItemIds: [input.priorityListening.knowledgeItemId],
    })
  : null;
return priorityTask ? { ...plan, tasks: [priorityTask, ...plan.tasks] } : plan;
```

- [ ] **Step 4: Show the priority card in TodayFlow**

Fetch `/api/listening/priority` alongside the existing session request. Render `PriorityListeningCard` above `DailyGoalControl`; the card links to the material and says “继续第 N 阶 · 当前步骤”. A priority-fetch failure must not block the ordinary question session.

```tsx
{priorityListening ? (
  <PriorityListeningCard priority={priorityListening} />
) : null}
<DailyGoalControl
  value={sessionData?.goal.targetMinutes ?? 15}
  disabled={isLoading || isSubmitting}
  onChange={updateGoal}
/>
```

- [ ] **Step 5: Run daily and component tests**

Run: `npm test -- tests/learning/daily-plan.test.ts tests/components/priority-listening-card.test.tsx`  
Expected: PASS.

- [ ] **Step 6: Commit Task 7**

```powershell
git add components/learning components/listening lib/app-data.ts lib/learning/daily-plan.ts tests
git commit -m "feat: prioritize due listening loops"
```

## Task 8: Verify the complete eight-stage loop

**Files:**
- Modify: `e2e/nihongo-path.spec.ts`
- Modify: `scripts/verify-listening-lab.ts`
- Modify: `tests/listening/*` only when verification exposes a missing assertion.

- [ ] **Step 1: Add deterministic eight-stage verification**

In `scripts/verify-listening-lab.ts`, verify the pure schedule chain with a fixed timestamp and assert that D28 produces no next stage. Keep this script database-aware only where the existing script already uses the database.

- [ ] **Step 2: Add a focused browser flow**

Add an E2E test that opens one N5 material, starts the loop, selects difficulty, advances to intensive listening, changes the sentence, reloads, and verifies the saved sentence and phase. Do not wait real review intervals in Playwright; schedule timing remains covered by deterministic unit/service tests.

- [ ] **Step 3: Run the complete unit suite**

Run: `npm test`  
Expected: all existing and new Vitest tests pass.

- [ ] **Step 4: Run the production build**

Run: `npm run build`  
Expected: Next.js production build completes with no type errors.

- [ ] **Step 5: Run listening verification**

Run: `npm run db:verify:listening-lab`  
Expected: verification reports all listening assets and loop schedule checks as valid. If local MySQL is unavailable, record the exact connection error and rely on migration-shape, repository, service, and build checks; do not disguise the skipped database check.

- [ ] **Step 6: Run the focused E2E test when the local database is available**

Run: `npm run e2e -- --grep "guided listening loop"`  
Expected: the focused flow passes at desktop and configured mobile viewport, with no page-level horizontal overflow.

- [ ] **Step 7: Inspect the final diff**

Run: `git status --short`, `git diff --check`, and `git diff --stat HEAD~7` (adjust the base only if fewer implementation commits were needed).  
Expected: no unrelated files, no whitespace errors, and every change maps to the design.

- [ ] **Step 8: Commit final verification changes**

```powershell
git add e2e/nihongo-path.spec.ts scripts/verify-listening-lab.ts tests
git commit -m "test: verify eight-stage listening loop"
```

## Plan self-review

- Spec coverage: schedule, persistence, state machine, APIs, focused UI, retelling support reduction, dashboard priority, errors, and verification each map to a task.
- Scope: upload, AI, dictionary, and contextual flashcards remain excluded as specified.
- Type consistency: `ListeningLoopStage`, `ListeningLoopPhase`, `ListeningLoopStatus`, `completeLoopStage`, `phasesForStage`, and loop action names are defined once and reused.
- No placeholder steps remain; each code-changing task includes concrete tests, implementation shape, commands, and expected results.
