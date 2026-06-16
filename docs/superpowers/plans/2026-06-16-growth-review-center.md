# 成长复盘中心 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 `/progress` 成长复盘中心，把用户最近七天的学习证据汇总为周报告、薄弱点和下一步行动。

**Architecture:** 新增 `lib/growth` 作为纯领域层，负责把仓库读到的学习证据转换成页面模型。数据库访问放在 `lib/db/repositories/growth-repository.ts`，页面组件放在 `components/growth`，Next 页面只负责取数和组合 UI。

**Tech Stack:** Next.js App Router, React Server Components, TypeScript, MySQL, Vitest, Tailwind CSS, lucide-react。

---

## File Structure

- Create: `lib/growth/types.ts`  
  定义成长复盘页面模型、能力维度、薄弱点、行动入口和状态更新类型。

- Create: `lib/growth/summary.ts`  
  纯函数。输入原始证据，输出能力平衡、七日活动、薄弱点排序和状态更新草稿。

- Create: `lib/growth/service.ts`  
  用本地用户 `local-user` 聚合数据库证据并调用 `buildGrowthReport`。

- Create: `lib/db/repositories/growth-repository.ts`  
  提供第五阶段需要的只读聚合查询。

- Create: `components/growth/progress-overview.tsx`  
  顶部周概览和下一步建议。

- Create: `components/growth/skill-balance.tsx`  
  显示复习、阅读、听力、输出、发音能力状态。

- Create: `components/growth/activity-timeline.tsx`  
  显示最近七天学习活动。

- Create: `components/growth/weak-point-list.tsx`  
  显示薄弱点队列。

- Create: `components/growth/status-draft.tsx`  
  显示本周状态更新草稿。

- Create: `app/progress/page.tsx`  
  成长复盘页面。

- Modify: `components/app-shell.tsx`  
  增加“成长复盘”导航入口。

- Modify: `app/page.tsx` and `lib/app-data.ts` if needed  
  首页显示一个轻量成长复盘入口。

- Test: `tests/growth/summary.test.ts`  
  覆盖七日汇总、薄弱点排序、空状态和状态更新草稿。

## Tasks

### Task 1: Domain Model And Summary Rules

**Files:**
- Create: `lib/growth/types.ts`
- Create: `lib/growth/summary.ts`
- Test: `tests/growth/summary.test.ts`

- [ ] **Step 1: Write failing summary tests**

Create tests for:
- empty report still returns actions;
- seven-day activity maps dates in order;
- weak points prioritize due review, low dictation score, unfinished output;
- weekly draft mentions completed days and next focus.

- [ ] **Step 2: Run focused test**

Run: `npm test -- tests/growth/summary.test.ts`

Expected: FAIL because files do not exist.

- [ ] **Step 3: Implement types and pure summary builder**

Add typed input records and `buildGrowthReport(input, now)` with deterministic output.

- [ ] **Step 4: Run focused test**

Run: `npm test -- tests/growth/summary.test.ts`

Expected: PASS.

### Task 2: Database Aggregation Service

**Files:**
- Create: `lib/db/repositories/growth-repository.ts`
- Create: `lib/growth/service.ts`

- [ ] **Step 1: Add read-only repository queries**

Queries should return:
- completed study sessions in the last seven days;
- due memory count;
- recent answer event count and correct count;
- listening progress rows;
- output progress rows;
- pronunciation needs-practice count.

- [ ] **Step 2: Add service wrapper**

`getGrowthReport()` gets a connection, reads all evidence for `local-user`, releases connection, then calls `buildGrowthReport`.

- [ ] **Step 3: Reuse existing row mapping style**

Follow `listening-repository.ts` and `output-repository.ts` patterns for date coercion.

### Task 3: Progress Page UI

**Files:**
- Create: `app/progress/page.tsx`
- Create: `components/growth/progress-overview.tsx`
- Create: `components/growth/skill-balance.tsx`
- Create: `components/growth/activity-timeline.tsx`
- Create: `components/growth/weak-point-list.tsx`
- Create: `components/growth/status-draft.tsx`

- [ ] **Step 1: Build page shell**

Use `AppShell`, max width, existing stone/red palette, and no nested cards.

- [ ] **Step 2: Build overview and action cards**

Show core numbers and direct links to `/today`, `/review`, `/listening`, `/output`, `/reading`.

- [ ] **Step 3: Build skill balance and activity timeline**

Keep layout responsive: single column on mobile, two columns on desktop.

- [ ] **Step 4: Build weak point and status draft sections**

Render useful empty states when evidence is missing.

### Task 4: Navigation And Dashboard Entry

**Files:**
- Modify: `components/app-shell.tsx`
- Modify: `app/page.tsx` or add a dashboard component

- [ ] **Step 1: Add side navigation item**

Use a lucide chart icon and label `成长复盘`.

- [ ] **Step 2: Add dashboard link**

Add a compact homepage entry so users can discover `/progress` without opening the sidebar.

### Task 5: Verification

**Files:**
- No production file changes expected unless tests uncover issues.

- [ ] **Step 1: Run unit tests**

Run: `npm test`

Expected: all tests pass.

- [ ] **Step 2: Run production build**

Run: `npm run build`

Expected: Next build completes.

- [ ] **Step 3: Browser verification**

Open `http://localhost:3000/progress` in the in-app browser, verify desktop and mobile layout, links, and empty/low-data states.

- [ ] **Step 4: Commit**

Commit with message: `feat: add growth review center`.
