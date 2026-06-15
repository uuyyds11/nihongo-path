# N3-N1 进阶学习路线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有学习闭环上增加 N3、N2、N1 各三个可学习主题，并完成逐级解锁、今日学习、复习、阅读听力展示与 GitHub 发布。

**Architecture:** 先把课程代码、仓储查询和解锁逻辑从 N5/N4 专用实现推广为五级通用课程链，再按等级添加九个主题。课程仍使用现有内容表和学习状态表，高级阅读与听力通过知识项 `content` 元数据展示，不增加新的状态模型。

**Tech Stack:** Next.js 15、React 19、TypeScript、MySQL、Vitest、Testing Library、Tailwind CSS 4、Git/GitHub

---

### Task 1: 通用化五级课程类型与解锁链

**Files:**
- Modify: `lib/curriculum/types.ts`
- Modify: `lib/curriculum/index.ts`
- Modify: `lib/learning/course-unlock.ts`
- Modify: `lib/learning/route-progress.ts`
- Modify: `tests/learning/course-unlock.test.ts`
- Modify: `tests/learning/route-progress.test.ts`

- [ ] 扩展课程类型到 `"n5" | "n4" | "n3" | "n2" | "n1"` 和对应 `course-*` ID。
- [ ] 在课程目录增加 N3、N2、N1 元数据，顺序分别为 3、4、5。
- [ ] 将 `buildCourseUnlockState()` 改为遍历课程顺序；每级只有前一级全部完成后开放，级内只开放最早未完成主题。
- [ ] 路线构建直接渲染所有真实主题，不再创建未来等级假节点。
- [ ] 增加 N4 未完成锁 N3、N3 完成解锁 N2、N2 完成解锁 N1 的测试。
- [ ] 运行：

```powershell
$env:Path='E:\env\nodejs;' + $env:Path
npm test -- tests/learning/course-unlock.test.ts tests/learning/route-progress.test.ts
```

- [ ] 提交：

```powershell
git add lib/curriculum/types.ts lib/curriculum/index.ts lib/learning/course-unlock.ts lib/learning/route-progress.ts tests/learning/course-unlock.test.ts tests/learning/route-progress.test.ts
git commit -m "feat: generalize jlpt course progression"
```

### Task 2: 通用化仓储、资料库和新课选择

**Files:**
- Modify: `lib/db/repositories/curriculum-repository.ts`
- Modify: `lib/learning/session-service.ts`
- Modify: `lib/app-data.ts`
- Modify: `components/library/topic-overview.tsx`
- Modify: `tests/db/curriculum-repository.test.ts`
- Modify: `tests/components/topic-overview.test.tsx`

- [ ] SQL 从固定 `IN ('n5','n4')` 改为读取全部活跃课程，并使用 `courses.orderIndex`；若表中没有课程顺序字段，使用课程代码 CASE 映射 1-5。
- [ ] `CurriculumTopicSummary.courseCode` 扩展到 N1。
- [ ] `selectAllowedNewLessonTopicIds()` 使用通用解锁状态选择最早当前主题。
- [ ] `getCurriculumLibraryData()` 为五级课程生成统一状态和锁定原因。
- [ ] 资料库组件允许 N3-N1 分组，不增加等级专用分支。
- [ ] 运行相关仓储、会话和组件测试并提交。

### Task 3: 增加进阶内容工厂与质量校验

**Files:**
- Create: `lib/curriculum/advanced-topic.ts`
- Modify: `lib/curriculum/validate.ts`
- Modify: `tests/curriculum/validation.test.ts`

- [ ] 新增 `advancedItem()`，包装 `curriculumItem()` 并要求高级语法具有 `pattern`、`connection`、`commonMistake`、`discourseRole`。
- [ ] 阅读项要求 `passage`、`summary`、`focus`；听力项要求 `transcript`、`summary`、`focus`。
- [ ] 校验 N3-N1 缺少上述元数据时返回明确错误代码。
- [ ] 运行课程校验测试并提交。

### Task 4: 实现 N3 三主题

**Files:**
- Create: `lib/curriculum/topics/n3/causes-conditions.ts`
- Create: `lib/curriculum/topics/n3/workplace-reports.ts`
- Create: `lib/curriculum/topics/n3/explanatory-opinions.ts`
- Create: `tests/curriculum/n3-topics.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] 创建三个主题，每个三个课节、8-12 个知识项：
  - `n3-causes-conditions`
  - `n3-workplace-reports`
  - `n3-explanatory-opinions`
- [ ] 第一个主题前置为 `topic-n4-requests-rules`，后续主题依次前置。
- [ ] 每个主题至少包含 vocabulary、grammar、reading/listening、speaking。
- [ ] 全局课程校验通过后提交。

### Task 5: 实现 N2 三主题

**Files:**
- Create: `lib/curriculum/topics/n2/formal-procedures.ts`
- Create: `lib/curriculum/topics/n2/comparison-judgment.ts`
- Create: `lib/curriculum/topics/n2/news-society.ts`
- Create: `tests/curriculum/n2-topics.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] 创建 `n2-formal-procedures`、`n2-comparison-judgment`、`n2-news-society`。
- [ ] 第一个主题前置为 N3 最后主题。
- [ ] 阅读正文至少 120 日文字符，听力稿体现接近自然语速的信息密度。
- [ ] 运行课程测试并提交。

### Task 6: 实现 N1 三主题

**Files:**
- Create: `lib/curriculum/topics/n1/stance-nuance.ts`
- Create: `lib/curriculum/topics/n1/logical-arguments.ts`
- Create: `lib/curriculum/topics/n1/media-synthesis.ts`
- Create: `tests/curriculum/n1-topics.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] 创建 `n1-stance-nuance`、`n1-logical-arguments`、`n1-media-synthesis`。
- [ ] 第一个主题前置为 N2 最后主题。
- [ ] 内容包含抽象立场、反论、例证、隐含态度和综合概括。
- [ ] 运行课程测试并提交。

### Task 7: 幂等种子、迁移和 MySQL 验证

**Files:**
- Modify: `lib/db/seed.ts`
- Create: `lib/db/migrations/20260614-n3-n1-curriculum.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `scripts/verify-n3-n1-curriculum.ts`
- Modify: `package.json`
- Modify: `tests/db/curriculum-seed.test.ts`
- Create: `tests/db/n3-n1-curriculum-migration-shape.test.ts`

- [ ] 种子遍历课程目录写入 N3-N1 课程，并遍历完整课程集合写内容。
- [ ] 迁移 ID 为 `20260614-n3-n1-curriculum`。
- [ ] 验证脚本断言 3 门课程、9 个主题、27 个课节、至少 75 个知识项且所有项目有两种题型。
- [ ] 运行迁移、种子测试和真实 MySQL 验证并提交。

### Task 8: 高级阅读与听力展示

**Files:**
- Create: `components/library/advanced-content-panel.tsx`
- Modify: `components/library/topic-detail.tsx`
- Create: `tests/components/advanced-content-panel.test.tsx`

- [ ] 阅读项显示正文、结构关注点和中文摘要。
- [ ] 听力项显示听力稿、关注点和中文摘要，不把听力稿隐藏成答案。
- [ ] 长文本使用稳定行宽和自然换行，移动端无横向溢出。
- [ ] 运行组件测试并提交。

### Task 9: 全量验证与浏览器验收

**Files:**
- Modify only files where verification finds defects.

- [ ] 运行：

```powershell
$env:Path='E:\env\nodejs;' + $env:Path
npm run db:verify:n3-n1-curriculum
npm test
npm run build
```

- [ ] 启动 `http://localhost:3000`，检查首页路线、资料库、N3/N2/N1 主题详情和今日学习。
- [ ] 在 390x844 与桌面视口检查长文、锁定状态和课程分组。
- [ ] 检查浏览器控制台无错误并提交验收修复。

### Task 10: 发布到 GitHub

**Files:**
- Verify: `.gitignore`
- Verify: `.env.local` is untracked

- [ ] 运行 `git status --short` 和 `git diff --check`。
- [ ] 确认 `.env.local`、MySQL 密码、临时文件和微信图片未进入 Git。
- [ ] 提交剩余属于项目的计划文档。
- [ ] 推送 `main` 到 `origin`：

```powershell
git push origin main
```

- [ ] 用 GitHub 仓库页面或 `git ls-remote origin refs/heads/main` 确认远端 SHA 与本地一致。
