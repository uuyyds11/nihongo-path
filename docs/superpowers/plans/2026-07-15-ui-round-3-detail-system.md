# UI Round 3 Detail System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 统一 Nihongo Path 的按钮、状态面板、行内提示和加载骨架，让高频页面的细节体验保持高级一致。

**Architecture:** 新增 `components/ui/premium-state.tsx` 作为轻量共享视觉组件，不改变业务数据流。今日学习、复习页和个人词库只替换展示层样式，保留现有行为。

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind CSS, Lucide React, Vitest, Testing Library。

---

## File Structure

- Create: `components/ui/premium-state.tsx`
  - `PremiumActionLink`
  - `PremiumActionButton`
  - `PremiumStatusPanel`
  - `PremiumInlineNotice`
  - `PremiumSkeletonPanel`
- Create: `tests/components/premium-state.test.tsx`
  - 验证共享组件语义和关键样式分支。
- Modify: `components/learning/session-shell.tsx`
  - 使用共享组件替换错误、加载、行内提示和整理状态。
- Modify: `app/review/page.tsx`
  - 使用共享组件替换空状态和主按钮。
- Modify: `components/reading/personal-vocabulary.tsx`
  - 使用共享组件替换空状态和操作按钮。

## Task 1: Shared Detail Components

- [ ] **Step 1: Write tests**

Create `tests/components/premium-state.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  PremiumActionButton,
  PremiumActionLink,
  PremiumInlineNotice,
  PremiumSkeletonPanel,
  PremiumStatusPanel,
} from "@/components/ui/premium-state";

describe("premium state primitives", () => {
  it("renders links, buttons, status panels, notices and skeletons", () => {
    const click = vi.fn();

    render(
      <>
        <PremiumActionLink href="/today">开始学习</PremiumActionLink>
        <PremiumActionButton onClick={click}>重新加载</PremiumActionButton>
        <PremiumStatusPanel title="暂时没有内容" description="稍后再回来。" />
        <PremiumInlineNotice tone="danger">保存失败</PremiumInlineNotice>
        <PremiumSkeletonPanel aria-label="正在加载" />
      </>,
    );

    expect(screen.getByRole("link", { name: "开始学习" }).getAttribute("href")).toBe("/today");
    expect(screen.getByRole("button", { name: "重新加载" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "暂时没有内容" })).toBeTruthy();
    expect(screen.getByText("保存失败")).toBeTruthy();
    expect(screen.getByLabelText("正在加载")).toBeTruthy();
  });
});
```

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/premium-state.test.tsx`

Expected: FAIL because `components/ui/premium-state.tsx` does not exist.

- [ ] **Step 2: Implement components**

Create `components/ui/premium-state.tsx` with typed React components using `cn`, `Link`, and Lucide icons.

- [ ] **Step 3: Run tests**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/premium-state.test.tsx`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add components/ui/premium-state.tsx tests/components/premium-state.test.tsx
git commit -m "feat: add premium detail state primitives"
```

## Task 2: Today Session States

- [ ] **Step 1: Modify `components/learning/session-shell.tsx`**

Replace:

- custom red error panel with `PremiumStatusPanel`
- `InlineError` with `PremiumInlineNotice`
- `SessionSkeleton` with `PremiumSkeletonPanel`
- summary loading block with `PremiumStatusPanel`

- [ ] **Step 2: Run focused tests**

Run:

```powershell
E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/session-summary.test.tsx tests/components/premium-state.test.tsx
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add components/learning/session-shell.tsx
git commit -m "style: unify today session states"
```

## Task 3: Review and Vocabulary States

- [ ] **Step 1: Modify `app/review/page.tsx`**

Use `PremiumStatusPanel` and `PremiumActionLink` for the empty review state.

- [ ] **Step 2: Modify `components/reading/personal-vocabulary.tsx`**

Use `PremiumStatusPanel`, `PremiumActionLink`, `PremiumActionButton` for empty and action controls.

- [ ] **Step 3: Run focused tests**

Run:

```powershell
E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/premium-state.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add app/review/page.tsx components/reading/personal-vocabulary.tsx
git commit -m "style: unify review and vocabulary states"
```

## Final Verification

- [ ] Run full tests: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run`
- [ ] Run build: `$env:Path='E:\env\nodejs;' + $env:Path; E:\env\nodejs\npm.cmd run build`
- [ ] Restart dev server after build by clearing `.next` first.
- [ ] Capture screenshots for `/`, `/today`, `/review`, `/reading/vocabulary`.
- [ ] Push branch to GitHub.

