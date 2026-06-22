# 全站统一高级视觉系统实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将成长复盘及其后的全部学习页面统一为“今日学习”的黑色主视觉、白色内容区和柔和双层容器体系，同时保持现有业务功能不变。

**Architecture:** 在 `components/ui` 中建立无业务依赖的页面视觉原语，各路由和业务组件通过组合这些原语完成升级。先完成一级页面，再处理实验室详情和复杂交互组件，最后以测试、构建和桌面/移动截图验收收口。

**Tech Stack:** Next.js 15 App Router、React 19、TypeScript、Tailwind CSS 4、Lucide React、Vitest、Playwright CLI

---

### Task 1: 建立共享高级视觉原语

**Files:**
- Create: `components/ui/premium-page.tsx`
- Create: `tests/components/premium-page.test.tsx`

- [ ] **Step 1: 编写共享组件渲染测试**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PremiumMetric, PremiumPageHero, PremiumSurface } from "@/components/ui/premium-page";

describe("premium page primitives", () => {
  it("renders semantic hero, surface and metric content", () => {
    render(
      <>
        <PremiumPageHero eyebrow="成长复盘" title="看见学习变化" description="整理本周学习结果。" />
        <PremiumSurface aria-label="复盘内容">内容</PremiumSurface>
        <PremiumMetric label="连续学习" value="6 天" />
      </>,
    );
    expect(screen.getByRole("heading", { name: "看见学习变化" })).toBeInTheDocument();
    expect(screen.getByLabelText("复盘内容")).toHaveTextContent("内容");
    expect(screen.getByText("6 天")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/premium-page.test.tsx`

Expected: FAIL，提示 `@/components/ui/premium-page` 不存在。

- [ ] **Step 3: 实现共享组件**

```tsx
import type { ComponentType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PremiumPageHero({ eyebrow, title, description, aside, icon: Icon }: {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return (
    <section className="overflow-hidden rounded-[36px] bg-black/5 p-1.5 shadow-[0_28px_80px_rgba(8,8,7,0.2)]">
      <div className="grid gap-7 rounded-[30px] bg-[#080807] p-6 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-200">
            {Icon ? <Icon className="size-4" strokeWidth={1.8} /> : null}{eyebrow}
          </p>
          <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-[65ch] text-pretty leading-7 text-stone-300">{description}</p>
        </div>
        {aside ? <div className="rounded-[26px] bg-white/[0.06] p-1.5 ring-1 ring-white/10"><div className="rounded-[20px] bg-white/[0.045] p-4">{aside}</div></div> : null}
      </div>
    </section>
  );
}

export function PremiumSurface({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]", className)} {...props}><div className="h-full rounded-[28px] bg-white p-5 sm:p-6">{children}</div></section>;
}

export function PremiumMetric({ label, value }: { label: string; value: ReactNode }) {
  return <div className="rounded-2xl bg-white/[0.08] px-4 py-3 ring-1 ring-white/10"><p className="text-xs font-semibold text-stone-400">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums text-white">{value}</p></div>;
}
```

- [ ] **Step 4: 运行测试并确认通过**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/premium-page.test.tsx`

Expected: PASS。

- [ ] **Step 5: 提交共享组件**

```bash
git add components/ui/premium-page.tsx tests/components/premium-page.test.tsx
git commit -m "feat: add premium page visual primitives"
```

### Task 2: 改造成长复盘、复习和五十音一级页面

**Files:**
- Modify: `app/progress/page.tsx`
- Modify: `components/growth/progress-overview.tsx`
- Modify: `components/growth/skill-balance.tsx`
- Modify: `components/growth/weak-point-list.tsx`
- Modify: `components/growth/activity-timeline.tsx`
- Modify: `components/growth/status-draft.tsx`
- Modify: `app/review/page.tsx`
- Modify: `app/kana/page.tsx`
- Modify: `components/kana/kana-mode-tabs.tsx`
- Modify: `components/kana/kana-training-card.tsx`
- Modify: `components/kana/kana-practice.tsx`

- [ ] **Step 1: 将三个一级页面顶部替换为 `PremiumPageHero`**

成长复盘使用 `TrendingUp`，复习使用 `RotateCcw`，五十音使用 `BookOpen`。每个 hero 的 `aside` 只展示真实统计数据，不新增模拟数据。

- [ ] **Step 2: 将一级内容区改为 `PremiumSurface`**

移除 `rounded-lg border border-stone-300 bg-white shadow-sm`，使用共享双层容器；内部重复项使用 `rounded-2xl bg-stone-50 ring-1 ring-black/5`。

- [ ] **Step 3: 统一五十音交互控件**

模式切换改为 `rounded-full bg-stone-100 p-1.5` 分段控件；主按钮统一 `rounded-full bg-red-600`，次按钮使用 `rounded-full bg-stone-100 ring-1 ring-black/5`。

- [ ] **Step 4: 运行相关组件测试**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components tests/learning/kana-mode-practice.test.ts tests/content/kana.test.ts`

Expected: 全部 PASS。

- [ ] **Step 5: 提交基础学习页改造**

```bash
git add app/progress app/review app/kana components/growth components/kana
git commit -m "style: unify core learning pages"
```

### Task 3: 改造阅读、听力和输出实验室列表页

**Files:**
- Modify: `app/reading/page.tsx`
- Modify: `components/reading/reading-document-form.tsx`
- Modify: `app/listening/page.tsx`
- Modify: `components/listening/listening-library.tsx`
- Modify: `app/output/page.tsx`
- Modify: `components/output/output-library.tsx`

- [ ] **Step 1: 为三个实验室建立一致的黑色 hero**

阅读、听力、输出分别使用 `BookOpenText`、`Headphones`、`Mic2` 图标；右侧展示各自现有的数量、等级或推荐任务。

- [ ] **Step 2: 统一筛选和模式控件**

将筛选按钮改为横向可滚动的圆形分段控件，选中态使用 `bg-stone-950 text-white`，非选中态使用 `text-stone-600 hover:bg-white`。

- [ ] **Step 3: 统一内容列表**

列表外层使用 `PremiumSurface`，列表项使用 `rounded-[22px] bg-stone-50 ring-1 ring-black/5`，hover 仅使用轻微位移和柔和阴影。

- [ ] **Step 4: 运行实验室列表测试**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/reading-document-form.test.tsx tests/components/listening-library.test.tsx tests/components/output-library.test.tsx`

Expected: 全部 PASS。

- [ ] **Step 5: 提交实验室列表页改造**

```bash
git add app/reading/page.tsx app/listening/page.tsx app/output/page.tsx components/reading/reading-document-form.tsx components/listening/listening-library.tsx components/output/output-library.tsx
git commit -m "style: unify learning lab libraries"
```

### Task 4: 改造实验室详情工作区

**Files:**
- Modify: `components/reading/reading-workspace.tsx`
- Modify: `components/reading/personal-vocabulary.tsx`
- Modify: `components/listening/listening-workspace.tsx`
- Modify: `components/listening/dictation-panel.tsx`
- Modify: `components/listening/shadowing-panel.tsx`
- Modify: `components/output/output-workspace.tsx`
- Modify: `components/output/output-prompt-card.tsx`
- Modify: `components/output/output-submission-panel.tsx`
- Modify: `components/output/output-self-rating.tsx`

- [ ] **Step 1: 将详情顶部改为紧凑版黑色 hero**

保留返回路径、标题、等级和任务状态；桌面双栏、移动端单列。

- [ ] **Step 2: 将核心练习区改为统一白色工作台**

正文、听写、跟读、输出题目和提交区使用双层容器；不在内容面板内继续嵌套完整卡片，只用浅灰分区和 1px `ring`。

- [ ] **Step 3: 统一输入、录音和提交按钮状态**

输入框使用 `rounded-2xl bg-stone-100 ring-1 ring-black/5`；主提交为红色圆形按钮；播放、录音、重试等工具操作保持图标加文字并提供焦点状态。

- [ ] **Step 4: 运行详情页相关测试**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/listening-workspace.test.tsx tests/components/output-workspace.test.tsx tests/components/pronunciation-coach.test.tsx tests/reading/analyzer.test.ts`

Expected: 全部 PASS。

- [ ] **Step 5: 提交实验室详情改造**

```bash
git add components/reading components/listening components/output
git commit -m "style: unify learning lab workspaces"
```

### Task 5: 改造资料库、主题详情和学习路线

**Files:**
- Modify: `app/library/page.tsx`
- Modify: `components/library/topic-overview.tsx`
- Modify: `components/library/topic-detail.tsx`
- Modify: `components/library/advanced-content-panel.tsx`
- Modify: `app/settings/learning-path/page.tsx`
- Modify: `components/learning-path/learning-path-settings.tsx`

- [ ] **Step 1: 为资料库和学习路线加入黑色 hero**

资料库展示真实主题数量和当前路线；学习路线展示当前等级与训练偏好。

- [ ] **Step 2: 统一主题与路线内容面板**

主题列表、主题详情和路线设置使用 `PremiumSurface`；状态标签保留语义但取消厚边框。

- [ ] **Step 3: 统一设置控件**

单选、开关和保存操作保持原有行为，外观使用圆形分段或轻量列表行；保存按钮为唯一红色主操作。

- [ ] **Step 4: 运行资料库组件测试**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run tests/components/topic-overview.test.tsx tests/components/topic-detail.test.tsx tests/components/advanced-content-panel.test.tsx tests/placement/route-preferences.test.ts`

Expected: 全部 PASS。

- [ ] **Step 5: 提交资料与路线改造**

```bash
git add app/library app/settings/learning-path components/library components/learning-path
git commit -m "style: unify library and learning path"
```

### Task 6: 全局响应式与无障碍收口

**Files:**
- Modify: `components/app-shell.tsx`
- Modify: `components/navigation/app-nav-link.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: 检查移动导航宽度和滚动行为**

确保导航容器使用 `overflow-x-auto`、项目 `shrink-0`，页面根节点使用 `overflow-x-hidden`，390 像素下不截断当前项文字。

- [ ] **Step 2: 统一焦点和减少动态效果**

所有交互元素保留可见 `focus-visible`；在 `prefers-reduced-motion: reduce` 下关闭非必要位移和长过渡。

- [ ] **Step 3: 检查按钮和固定格式元素尺寸**

按钮最小高度 44 像素，统计块、模式控件和音频工具条具有稳定尺寸，动态文字不能推动相邻布局。

- [ ] **Step 4: 提交响应式收口**

```bash
git add components/app-shell.tsx components/navigation/app-nav-link.tsx app/globals.css
git commit -m "style: polish responsive premium system"
```

### Task 7: 完整验证、截图与上传

**Files:**
- Verify: all modified files
- Artifacts: `output/playwright/*.png`（仅本地验收，不提交）

- [ ] **Step 1: 运行完整测试**

Run: `E:\env\nodejs\node.exe node_modules/vitest/vitest.mjs run`

Expected: 75 个测试文件、299 项测试或更多全部 PASS。

- [ ] **Step 2: 运行生产构建**

Run: `$env:PATH='E:\env\nodejs;' + $env:PATH; E:\env\nodejs\npm.cmd run build`

Expected: Next.js 编译、类型检查和静态页面生成全部成功。

- [ ] **Step 3: 重启开发服务器**

Run: `E:\env\nodejs\node.exe node_modules/next/dist/bin/next dev -p 3000`

Expected: `http://localhost:3000` 可访问。

- [ ] **Step 4: 截图检查一级页面**

使用 Edge channel 分别以 `1440x1000` 和 `390x844` 检查 `/progress`、`/review`、`/kana`、`/reading`、`/listening`、`/output`、`/library`、`/settings/learning-path`。

Expected: 无横向溢出、无文字遮挡、hero 与内容容器视觉一致。

- [ ] **Step 5: 检查工作区并上传**

```bash
git status --short
git push origin codex/listening-lab
```

Expected: 工作区干净，远端分支包含全部实施提交。
