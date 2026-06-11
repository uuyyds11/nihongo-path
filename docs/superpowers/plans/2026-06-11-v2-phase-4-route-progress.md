# V2 Phase 4A Evidence-backed Route Progress Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace placeholder dashboard route and streak values with persisted, evidence-backed learning progress.

**Architecture:** Repository functions return topic progress aggregates, completed study dates, and due counts. A pure route-progress module calculates streak and stage states. `getDashboardData` composes these values and the dashboard components render the result.

**Tech Stack:** Next.js 15, React 19, TypeScript, MySQL 8, Vitest, Testing Library

---

### Task 1: Define route progress calculations

**Files:**
- Create: `lib/learning/route-progress.ts`
- Create: `tests/learning/route-progress.test.ts`

- [ ] Write failing tests for streak calculation, stage ordering, partial progress, completed progress, and locked future JLPT levels.
- [ ] Run `npm test -- tests/learning/route-progress.test.ts` and confirm the missing module failure.
- [ ] Implement typed pure functions for streak and route construction.
- [ ] Re-run the focused test and confirm it passes.
- [ ] Commit with `feat: calculate evidence-backed route progress`.

### Task 2: Query route evidence

**Files:**
- Modify: `lib/db/repositories/curriculum-repository.ts`
- Modify: `lib/db/repositories/session-repository.ts`
- Create: `tests/db/route-progress-repository.test.ts`

- [ ] Write failing mapper and SQL-shape tests.
- [ ] Run `npm test -- tests/db/route-progress-repository.test.ts`.
- [ ] Add a distinct active-item topic aggregate query, completed-session-date query, and due-memory count query.
- [ ] Re-run the focused repository tests.
- [ ] Commit with `feat: query dashboard route evidence`.

### Task 3: Compose dashboard data

**Files:**
- Modify: `lib/app-data.ts`
- Modify: `tests/learning/daily-plan.test.ts`

- [ ] Add a failing dashboard composition test around the route-progress input boundary.
- [ ] Replace the hard-coded streak and static route selection with repository evidence and pure calculations.
- [ ] Preserve the existing daily-plan and kana compatibility behavior.
- [ ] Run the affected learning and repository tests.
- [ ] Commit with `feat: expose real dashboard progress`.

### Task 4: Render route states

**Files:**
- Modify: `components/dashboard/route-map.tsx`
- Modify: `components/dashboard/stats-strip.tsx`
- Modify: `app/page.tsx`
- Create: `tests/components/route-map.test.tsx`

- [ ] Write failing component tests for current, complete, progress, and locked states.
- [ ] Render progress counts, status labels, current action, and accessible links.
- [ ] Update the statistics strip to label persisted values accurately.
- [ ] Run the component tests.
- [ ] Commit with `feat: show route progress on dashboard`.

### Task 5: Verify end to end

**Files:**
- Create: `scripts/verify-route-progress.ts`
- Modify: `package.json`

- [ ] Add MySQL assertions for topic totals, completed counts, due count, and completed study dates.
- [ ] Run `npm test`.
- [ ] Run `npm run db:verify:route-progress`.
- [ ] Run `npm run build`.
- [ ] Open `/` in the in-app browser and verify progress, current-route emphasis, locked stages, and navigation.
- [ ] Commit with `test: verify route progress end to end`.

