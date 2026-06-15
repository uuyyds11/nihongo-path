# 阅读训练实验室 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可导入文章、点词解释、收藏个人词句并接入 FSRS 的阅读训练实验室。

**Architecture:** 以独立的阅读领域模块负责文本分析和业务规则，MySQL 仓储负责材料与收藏持久化。收藏内容动态映射为现有知识项和题目，使今日学习、FSRS 和掌握度无需复制新调度器。

**Tech Stack:** Next.js 15、React 19、TypeScript、MySQL、Vitest、Tailwind CSS、现有 FSRS 学习核心。

---

### Task 1: 文本分析领域

**Files:**
- Create: `lib/reading/types.ts`
- Create: `lib/reading/analyzer.ts`
- Test: `tests/reading/analyzer.test.ts`

- [ ] 编写句子切分、日语词元回退和词典匹配失败测试。
- [ ] 运行 `npm test -- tests/reading/analyzer.test.ts`，确认测试失败。
- [ ] 实现 `splitJapaneseSentences()`、`segmentJapaneseText()` 和 `analyzeReadingText()`。
- [ ] 再次运行测试并确认通过。
- [ ] 提交 `feat: add reading text analysis`。

### Task 2: MySQL 数据模型与仓储

**Files:**
- Create: `lib/db/migrations/20260615-reading-lab.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `lib/db/repositories/reading-repository.ts`
- Test: `tests/db/reading-migration-shape.test.ts`
- Test: `tests/db/reading-repository.test.ts`

- [ ] 编写两张业务表、隐藏课程主题和唯一索引的迁移形状测试。
- [ ] 编写材料、收藏、词典和停用个人卡的仓储映射测试。
- [ ] 运行相关测试并确认失败。
- [ ] 实现迁移与参数化仓储。
- [ ] 运行相关测试并确认通过。
- [ ] 提交 `feat: persist reading lab content`。

### Task 3: 阅读服务与 API

**Files:**
- Create: `lib/reading/service.ts`
- Create: `app/api/reading/documents/route.ts`
- Create: `app/api/reading/documents/[id]/route.ts`
- Create: `app/api/reading/saved-items/route.ts`
- Create: `app/api/reading/saved-items/[id]/route.ts`
- Test: `tests/reading/service.test.ts`
- Test: `tests/api/reading-routes.test.ts`

- [ ] 编写材料验证、重复收藏和动态学习卡测试。
- [ ] 编写 API 400、404、成功和删除测试。
- [ ] 运行测试并确认失败。
- [ ] 实现事务化 CRUD、分析加载、收藏和取消收藏。
- [ ] 实现 API 输入收窄与中文错误信息。
- [ ] 运行测试并确认通过。
- [ ] 提交 `feat: add reading lab services`。

### Task 4: 阅读实验室界面

**Files:**
- Create: `app/reading/page.tsx`
- Create: `app/reading/[id]/page.tsx`
- Create: `components/reading/reading-lab.tsx`
- Create: `components/reading/reading-document-form.tsx`
- Create: `components/reading/reading-workspace.tsx`
- Modify: `components/app-shell.tsx`
- Test: `tests/components/reading-lab.test.tsx`
- Test: `tests/components/reading-workspace.test.tsx`

- [ ] 编写空状态、导入表单、点词详情、收藏词语和收藏句子测试。
- [ ] 运行测试并确认失败。
- [ ] 实现材料列表和导入表单。
- [ ] 实现逐句正文、可点击词元和就地错误反馈。
- [ ] 增加“阅读实验室”导航入口并检查键盘可用性。
- [ ] 运行组件测试并确认通过。
- [ ] 提交 `feat: build reading lab experience`。

### Task 5: FSRS 闭环与个人词库

**Files:**
- Create: `app/reading/vocabulary/page.tsx`
- Create: `components/reading/personal-vocabulary.tsx`
- Create: `app/api/reading/practice/route.ts`
- Modify: `components/app-shell.tsx`
- Test: `tests/components/personal-vocabulary.test.tsx`
- Test: `tests/api/reading-practice-route.test.ts`
- Modify: `tests/learning/session-service.test.ts`

- [ ] 编写个人词库状态与首次练习进入 FSRS 的测试。
- [ ] 运行测试并确认失败。
- [ ] 实现个人词库页面和一次性自评练习接口。
- [ ] 使用现有 `submitAnswer()`，阶段固定为 `free_practice`。
- [ ] 验证个人卡到期后可被今日学习加载。
- [ ] 运行相关测试并确认通过。
- [ ] 提交 `feat: connect reading saves to fsrs`。

### Task 6: 数据库、构建与浏览器验收

**Files:**
- Create: `scripts/verify-reading-lab.ts`
- Modify: `package.json`
- Modify: `e2e/nihongo-path.spec.ts`

- [ ] 增加 `db:verify:reading-lab`，在事务中验证材料、收藏和个人卡。
- [ ] 运行 `npm test`。
- [ ] 运行 `npm run db:migrate` 和 `npm run db:verify:reading-lab`。
- [ ] 运行 `npm run build`。
- [ ] 启动开发服务器并检查桌面端完整流程。
- [ ] 在 390x844 检查正文、词语详情和表单无页面级横向溢出。
- [ ] 记录 Playwright 环境是否可用。
- [ ] 提交 `test: verify reading lab workflow`。

## 完成定义

- 用户可创建、查看和删除阅读材料。
- 本地课程词语可点击查看可靠解释，未知词不伪造释义。
- 词语和句子收藏可进入个人词库。
- 收藏卡经过练习后写入现有 FSRS 与掌握度。
- 数据迁移、完整测试、生产构建和浏览器验收通过。
