# 输出训练实验室 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** 为 Nihongo Path 增加第四阶段“输出训练实验室”，让 N5-N1 学习者完成场景复述、关键词造句和短写作，并将结果接入现有复习闭环。  
**Architecture:** 基于现有课程、阅读、听力内容生成结构化输出任务；使用独立 `output_progress` 存储训练细节；复用 `submitAnswer()` 写入学习证据。  
**Tech Stack:** Next.js 15、React 19、TypeScript、MySQL、Vitest、Tailwind CSS、现有 FSRS 学习核心。

---

### Task 1: 输出任务领域模型
**Files:**
- Create: `lib/output/types.ts`
- Create: `lib/output/catalog.ts`
- Create: `lib/output/evaluation.ts`
- Test: `tests/output/catalog.test.ts`
- Test: `tests/output/evaluation.test.ts`

- [ ] 编写 N5-N1 输出任务目录、分级筛选和最小完成度评测测试。
- [ ] 实现任务类型、场景来源映射、关键词检查和中文反馈。
- [ ] 运行测试并确认通过。
- [ ] 提交 `feat: add output lab domain`。

### Task 2: MySQL 进度与服务层
**Files:**
- Create: `lib/db/migrations/20260616-output-lab.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `lib/db/repositories/output-repository.ts`
- Create: `lib/output/service.ts`
- Test: `tests/db/output-migration-shape.test.ts`
- Test: `tests/output/service.test.ts`

- [ ] 编写输出进度表结构、状态流转与幂等更新测试。
- [ ] 实现迁移、仓储和服务层。
- [ ] 接通 `submitAnswer()` 与输出进度事务更新。
- [ ] 运行测试并确认通过。
- [ ] 提交 `feat: persist output practice progress`。

### Task 3: 输出实验室 API
**Files:**
- Create: `app/api/output/route.ts`
- Create: `app/api/output/[taskId]/route.ts`
- Create: `app/api/output/[taskId]/event/route.ts`
- Create: `app/api/output/[taskId]/submit/route.ts`
- Create: `app/api/output/[taskId]/self-rating/route.ts`
- Test: `tests/api/output-routes.test.ts`

- [ ] 编写列表、详情、输入校验、404 和幂等键测试。
- [ ] 实现五组路由与中文错误文案。
- [ ] 运行 API 测试并确认通过。
- [ ] 提交 `feat: expose output lab APIs`。

### Task 4: 输出实验室界面
**Files:**
- Create: `app/output/page.tsx`
- Create: `app/output/[taskId]/page.tsx`
- Create: `components/output/output-library.tsx`
- Create: `components/output/output-workspace.tsx`
- Create: `components/output/output-prompt-card.tsx`
- Create: `components/output/output-submission-panel.tsx`
- Create: `components/output/output-self-rating.tsx`
- Modify: `components/app-shell.tsx`
- Test: `tests/components/output-library.test.tsx`
- Test: `tests/components/output-workspace.test.tsx`

- [ ] 编写分级筛选、任务卡、提示展开、提交区和自评组件测试。
- [ ] 实现目录页与三步工作台。
- [ ] 接通提示查看、参考答案查看、文本提交和自评。
- [ ] 导航新增“输出实验室”。
- [ ] 运行组件测试并确认通过。
- [ ] 提交 `feat: build output lab experience`。

### Task 5: 今日学习与验证
**Files:**
- Modify: `lib/learning/daily-plan.ts`
- Modify: `components/learning/today-flow.tsx`（如需要）
- Create: `scripts/verify-output-lab.ts`
- Modify: `package.json`
- Modify: `e2e/nihongo-path.spec.ts`

- [ ] 把输出训练纳入每日学习建议或后续推荐动作。
- [ ] 增加数据库与工作流验证脚本。
- [ ] 运行 Vitest、迁移、构建与浏览器验收。
- [ ] 检查移动端宽度与核心交互可用性。
- [ ] 提交 `test: verify output lab workflow`。

## 完成定义

- 输出实验室在 N5-N1 至少各有可进入任务
- 复述、造句、短写作首批流程可用
- 输出进度和学习证据成功持久化
- 页面、接口、测试、构建和浏览器验收通过
