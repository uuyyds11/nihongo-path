# V6 Learning Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把今日学习结束页升级为可解释本轮表现、推荐下一步并支持轻量学习语气的闭环体验。

**Architecture:** 保持现有 session API 和数据库不变。新增一个纯展示模型函数，把 `SessionSummaryRecord` 和目标时长转换为稳定 UI 文案；组件只负责渲染，业务规则集中在 `lib/learning/session-closure.ts`。

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind CSS, Vitest, Testing Library。

---

## File Structure

- Create: `lib/learning/session-closure.ts`
  - 负责根据 session summary 生成结束页标题、语气、推荐动作、薄弱项文案和行动链接。
- Create: `tests/learning/session-closure.test.ts`
  - 覆盖低正确率、高正确率、轻量模式和空 summary。
- Create: `tests/components/session-summary.test.tsx`
  - 验证结束页核心文案和行动按钮。
- Modify: `components/learning/session-summary.tsx`
  - 使用闭环视图模型重做结束页信息层级。
- Modify: `components/learning/daily-goal-control.tsx`
  - 给 10 分钟目标补充“轻量保持”语气。

## Task 1: Build Closure View Model

- [ ] **Step 1: Write failing tests**

Create `tests/learning/session-closure.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { buildSessionClosure } from "@/lib/learning/session-closure";
import type { SessionSummaryRecord } from "@/lib/learning/core-types";

function summary(overrides: Partial<SessionSummaryRecord> = {}): SessionSummaryRecord {
  return {
    completedTaskCount: 6,
    correctCount: 5,
    incorrectCount: 1,
    practicedItemIds: ["kana-a", "kana-i"],
    weakItemIds: ["kana-i"],
    retryTaskCount: 1,
    nextAction: "明天继续复习薄弱项。",
    ...overrides,
  };
}

describe("buildSessionClosure", () => {
  it("recommends review first when accuracy is low", () => {
    const closure = buildSessionClosure(summary({ correctCount: 2, incorrectCount: 4 }), 15);
    expect(closure.tone).toBe("review_first");
    expect(closure.primaryAction.href).toBe("/review");
  });

  it("encourages continuing when the round is stable", () => {
    const closure = buildSessionClosure(summary({ correctCount: 6, incorrectCount: 0, weakItemIds: [] }), 15);
    expect(closure.tone).toBe("steady");
    expect(closure.primaryAction.href).toBe("/");
  });

  it("uses a light message for a ten minute goal", () => {
    const closure = buildSessionClosure(summary(), 10);
    expect(closure.modeLabel).toBe("轻量保持");
    expect(closure.headline).toContain("保持住");
  });

  it("handles an empty completed round without harsh scoring", () => {
    const closure = buildSessionClosure(summary({ completedTaskCount: 0, correctCount: 0, incorrectCount: 0 }), 10);
    expect(closure.accuracy).toBe(0);
    expect(closure.headline).toContain("打开学习");
  });
});
```

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/learning/session-closure.test.ts`

Expected: FAIL because `@/lib/learning/session-closure` does not exist.

- [ ] **Step 2: Implement minimal view model**

Create `lib/learning/session-closure.ts` exporting:

```ts
import type { DailyGoalMinutes, SessionSummaryRecord } from "@/lib/learning/core-types";

export type SessionClosureTone = "light" | "review_first" | "steady";

export interface SessionClosureAction {
  label: string;
  href: string;
  variant: "primary" | "secondary";
}

export interface SessionClosureViewModel {
  tone: SessionClosureTone;
  modeLabel: string;
  headline: string;
  coachNote: string;
  accuracy: number;
  weakPointLabel: string;
  nextStepTitle: string;
  nextStepDetail: string;
  primaryAction: SessionClosureAction;
  secondaryActions: SessionClosureAction[];
}

export function buildSessionClosure(
  summary: SessionSummaryRecord,
  targetMinutes: DailyGoalMinutes,
): SessionClosureViewModel {
  const accuracy =
    summary.completedTaskCount > 0
      ? Math.round((summary.correctCount / summary.completedTaskCount) * 100)
      : 0;
  const isLight = targetMinutes === 10;
  const hasWeakPoints = summary.weakItemIds.length > 0 || summary.incorrectCount > 0;

  if (summary.completedTaskCount === 0) {
    return {
      tone: "light",
      modeLabel: "轻量保持",
      headline: "今天先保持打开学习的习惯。",
      coachNote: "没有形成有效答题记录，先不评价正确率。明天从当前队列继续就好。",
      accuracy,
      weakPointLabel: "暂无有效薄弱项",
      nextStepTitle: "下一步",
      nextStepDetail: "回到仪表盘，等下一轮学习重新生成任务。",
      primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
      secondaryActions: [
        { label: "查看复习", href: "/review", variant: "secondary" },
        { label: "听力实验室", href: "/listening", variant: "secondary" },
      ],
    };
  }

  if (isLight) {
    return {
      tone: "light",
      modeLabel: "轻量保持",
      headline: "今天保持住了，先让大脑休息一下。",
      coachNote: summary.nextAction,
      accuracy,
      weakPointLabel: hasWeakPoints ? `${summary.weakItemIds.length} 个薄弱项需要回看` : "这一轮没有新增薄弱项",
      nextStepTitle: "今天的建议",
      nextStepDetail: hasWeakPoints ? "保留复习队列，下一轮先处理薄弱项。" : "轻量日不用追加任务，保持连续性就是完成。",
      primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
      secondaryActions: [
        { label: "查看复习", href: "/review", variant: "secondary" },
        { label: "听力实验室", href: "/listening", variant: "secondary" },
      ],
    };
  }

  if (accuracy < 70 || hasWeakPoints) {
    return {
      tone: "review_first",
      modeLabel: "标准学习",
      headline: "先稳住薄弱项，再继续推进。",
      coachNote: summary.nextAction,
      accuracy,
      weakPointLabel: hasWeakPoints ? `${summary.weakItemIds.length} 个薄弱项已进入后续复习` : "本轮正确率偏低",
      nextStepTitle: "下一步优先",
      nextStepDetail: "先进入复习，把刚才不稳的内容用另一种形式再过一遍。",
      primaryAction: { label: "查看复习", href: "/review", variant: "primary" },
      secondaryActions: [
        { label: "返回仪表盘", href: "/", variant: "secondary" },
        { label: "听力实验室", href: "/listening", variant: "secondary" },
      ],
    };
  }

  return {
    tone: "steady",
    modeLabel: "标准学习",
    headline: "这一轮很稳，可以继续往前走。",
    coachNote: summary.nextAction,
    accuracy,
    weakPointLabel: "这一轮没有新增薄弱项",
    nextStepTitle: "下一步推荐",
    nextStepDetail: "可以回到仪表盘继续今日路线，或者切到听力实验室做一轮输入强化。",
    primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
    secondaryActions: [
      { label: "查看复习", href: "/review", variant: "secondary" },
      { label: "听力实验室", href: "/listening", variant: "secondary" },
    ],
  };
}
```

- [ ] **Step 3: Run tests**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/learning/session-closure.test.ts`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add lib/learning/session-closure.ts tests/learning/session-closure.test.ts
git commit -m "feat: model learning closure guidance"
```

## Task 2: Upgrade Session Summary UI

- [ ] **Step 1: Write component tests**

Create `tests/components/session-summary.test.tsx` that renders `SessionSummary` and asserts:

1. Low accuracy shows `先稳住薄弱项`.
2. Ten minute target shows `轻量保持`.
3. Actions include `查看复习` and `听力实验室`.

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/session-summary.test.tsx`

Expected: FAIL until the component uses the new view model.

- [ ] **Step 2: Update component**

Modify `components/learning/session-summary.tsx` to:

1. Call `buildSessionClosure(summary, targetMinutes)`.
2. Use the closure headline and coach note.
3. Show mode label, weak point label, and next-step detail.
4. Render primary and secondary actions from the model.

- [ ] **Step 3: Run component test**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/session-summary.test.tsx`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add components/learning/session-summary.tsx tests/components/session-summary.test.tsx
git commit -m "feat: upgrade session summary closure"
```

## Task 3: Add Light Goal Copy

- [ ] **Step 1: Inspect current component**

Read `components/learning/daily-goal-control.tsx` and keep its existing segmented control behavior.

- [ ] **Step 2: Update copy only**

Show `10 分钟 · 轻量保持` or nearby helper text when value is `10`. Do not add new target values.

- [ ] **Step 3: Run focused tests**

Run:

```powershell
E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/learning/session-closure.test.ts tests/components/session-summary.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add components/learning/daily-goal-control.tsx
git commit -m "style: clarify light daily goal"
```

## Final Verification

- [ ] Run full tests: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run`
- [ ] Run build: `E:\env\nodejs\npm.cmd run build`
- [ ] Start dev server on port 3000.
- [ ] Open `/today` and verify summary/light mode layout visually.
- [ ] Push branch to GitHub.

