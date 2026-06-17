# 第二轮 UI 升级 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 优化真实学习过程页，让今日学习、复习、五十音和阅读页面更清晰、更可行动。

**Architecture:** 保持现有 Next.js App Router、React Client Components 和 Tailwind CSS。主要改造现有组件结构和中文文案，不改数据库和核心学习逻辑。

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS v4, lucide-react, Vitest。

---

## Task 1: 今日学习工作台

**Files:**
- Modify: `app/today/page.tsx`
- Modify: `components/learning/daily-goal-control.tsx`
- Modify: `components/learning/session-shell.tsx`
- Modify: `components/learning/session-question-card.tsx`
- Modify: `components/learning/answer-feedback.tsx`
- Modify: `components/learning/session-summary.tsx`

- [ ] 页面标题改为“今天的学习队列”。
- [ ] 学习目标控件改成轻量工具条。
- [ ] SessionShell 顶部显示阶段、当前进度和计划时长。
- [ ] 题目卡片强化输入区和提交按钮。
- [ ] 反馈和总结文案改成正常中文并保持可行动。

## Task 2: 复习与五十音

**Files:**
- Modify: `app/review/page.tsx`
- Modify: `app/kana/page.tsx`
- Modify: `components/kana/kana-learning-panel.tsx`

- [ ] 复习页增加总数、分组数量和下一步入口。
- [ ] 复习项改为紧凑扫描行。
- [ ] 五十音页增加当前训练模式说明。
- [ ] 保持现有训练组件逻辑不变。

## Task 3: 阅读工作区

**Files:**
- Modify: `app/reading/page.tsx`
- Modify: `components/reading/reading-document-form.tsx`
- Modify: `components/reading/reading-workspace.tsx`

- [ ] 阅读入口页重排为材料库和导入区。
- [ ] 导入表单修正文案和错误提示。
- [ ] 阅读正文页让词语助手成为普通辅助面板。
- [ ] 保留删除材料操作，但降低视觉优先级。

## Task 4: Verification

**Files:**
- No production file changes expected unless verification reveals issues.

- [ ] Run `E:\env\nodejs\node.exe .\node_modules\vitest\vitest.mjs run`.
- [ ] Run `npm run build` with `E:\env\nodejs` on PATH.
- [ ] Browser verify `/today`, `/review`, `/kana`, `/reading`, and one `/reading/[id]` if a document exists.
- [ ] Mobile width check for no horizontal overflow.
- [ ] Commit with message `style: refine study flow ui`.
