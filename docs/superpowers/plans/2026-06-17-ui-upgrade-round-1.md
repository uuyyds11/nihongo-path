# 第一轮 UI 升级 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 Nihongo Path 的首页、导航、成长复盘、听力列表和输出列表升级为更清晰的学习桌界面。

**Architecture:** 保持 Next.js App Router 和 Tailwind CSS。新增少量客户端导航组件用于 active state；其余页面继续沿用现有服务端取数和客户端筛选模式。

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS v4, lucide-react, Vitest。

---

## Task 1: 应用框架导航

**Files:**
- Create: `components/navigation/app-nav-link.tsx`
- Modify: `components/app-shell.tsx`

- [ ] 增加客户端 active link，根据 `usePathname()` 高亮当前页面。
- [ ] 将导航按“学习”“实验室”“资料与设置”分组。
- [ ] 保持移动端横向滚动导航可用。

## Task 2: 首页主工作台

**Files:**
- Modify: `components/dashboard/today-card.tsx`
- Modify: `components/dashboard/progress-card.tsx`
- Modify: `components/dashboard/stats-strip.tsx`
- Modify: `components/dashboard/route-map.tsx`

- [ ] 让今日学习卡片成为视觉主入口。
- [ ] 任务队列增加总预计时间和更清楚的下一步文案。
- [ ] 统计和复盘入口变成辅助信息。
- [ ] 路线图降低视觉噪音，突出当前阶段。

## Task 3: 成长复盘轻重排

**Files:**
- Modify: `components/growth/progress-overview.tsx`
- Modify: `components/growth/skill-balance.tsx`
- Modify: `components/growth/status-draft.tsx`

- [ ] 顶部先显示本周结论和行动按钮。
- [ ] 能力卡片减少重复边框和同权感。
- [ ] 状态草稿使用文本框式外观。

## Task 4: 听力与输出列表

**Files:**
- Modify: `components/listening/listening-library.tsx`
- Modify: `components/output/output-library.tsx`

- [ ] 增加推荐继续练区域。
- [ ] 筛选条改为工具栏视觉。
- [ ] 卡片改为紧凑扫描结构。
- [ ] 文案保持中文清晰，不展示过多重复描述。

## Task 5: 验证

**Files:**
- No production file changes expected unless verification reveals issues.

- [ ] Run: `E:\env\nodejs\node.exe .\node_modules\vitest\vitest.mjs run`
- [ ] Run: with PATH including `E:\env\nodejs`, `npm run build`
- [ ] Browser check: `/`, `/progress`, `/listening`, `/output` desktop and mobile width.
- [ ] Commit with message `style: upgrade learning workspace ui`
