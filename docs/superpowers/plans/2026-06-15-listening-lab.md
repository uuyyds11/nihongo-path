# 听力实验室与精听跟读 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 N5-N1 课程听力建立稳定本地音频、四步精听流程和 FSRS 复习闭环。

**Architecture:** 从现有课程 `listening` 知识项生成目录，本地 MP3 作为唯一标准音源。听力进度单独保存细粒度训练数据，听写和跟读通过现有 `submitAnswer()` 更新记忆与掌握度。

**Tech Stack:** Next.js 15、React 19、TypeScript、MySQL、Vitest、Tailwind CSS、现有 FSRS 学习核心。

---

### Task 1: 听力目录和听写评分

**Files:**
- Create: `lib/listening/types.ts`
- Create: `lib/listening/catalog.ts`
- Create: `lib/listening/dictation.ts`
- Test: `tests/listening/catalog.test.ts`
- Test: `tests/listening/dictation.test.ts`

- [ ] 编写 N5-N1 目录、正文回退、音频路径和日文相似度测试。
- [ ] 运行测试并确认因模块缺失而失败。
- [ ] 实现目录构造、句子切分、假名统一和 Levenshtein 评分。
- [ ] 运行测试并确认通过。
- [ ] 提交 `feat: add listening lab domain`。

### Task 2: 音频资产

**Files:**
- Create: `scripts/generate-listening-audio.ts`
- Create: `public/audio/listening/*.mp3`
- Modify: `package.json`
- Test: `tests/listening/audio-assets.test.ts`

- [ ] 编写每个听力知识项必须存在非空 MP3 的测试。
- [ ] 实现从课程目录生成本地音频的脚本。
- [ ] 运行脚本并保存生成资产。
- [ ] 运行音频资产测试并确认通过。
- [ ] 提交 `feat: add local listening audio library`。

### Task 3: MySQL 进度与服务

**Files:**
- Create: `lib/db/migrations/20260615-listening-lab.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `lib/db/repositories/listening-repository.ts`
- Create: `lib/listening/service.ts`
- Test: `tests/db/listening-migration-shape.test.ts`
- Test: `tests/listening/service.test.ts`

- [ ] 编写进度表、映射、事件计数、最佳分数和跟读状态测试。
- [ ] 实现幂等迁移和参数化仓储。
- [ ] 实现目录加载、事件、听写和跟读服务。
- [ ] 听写与跟读调用现有 `submitAnswer()`。
- [ ] 运行测试并确认通过。
- [ ] 提交 `feat: persist listening practice progress`。

### Task 4: 听力 API

**Files:**
- Create: `app/api/listening/route.ts`
- Create: `app/api/listening/[knowledgeItemId]/route.ts`
- Create: `app/api/listening/[knowledgeItemId]/event/route.ts`
- Create: `app/api/listening/[knowledgeItemId]/dictation/route.ts`
- Create: `app/api/listening/[knowledgeItemId]/shadowing/route.ts`
- Test: `tests/api/listening-routes.test.ts`

- [ ] 编写 GET、404、输入验证和幂等键测试。
- [ ] 实现五组路由和中文可操作错误。
- [ ] 运行 API 测试并确认通过。
- [ ] 提交 `feat: expose listening lab APIs`。

### Task 5: 听力实验室界面

**Files:**
- Create: `app/listening/page.tsx`
- Create: `app/listening/[knowledgeItemId]/page.tsx`
- Create: `components/listening/listening-library.tsx`
- Create: `components/listening/listening-workspace.tsx`
- Create: `components/listening/listening-audio-player.tsx`
- Create: `components/listening/dictation-panel.tsx`
- Create: `components/listening/shadowing-panel.tsx`
- Modify: `components/app-shell.tsx`
- Test: `tests/components/listening-library.test.tsx`
- Test: `tests/components/listening-workspace.test.tsx`

- [ ] 编写等级筛选、四步流程、原文揭示、听写和自评组件测试。
- [ ] 实现课程化列表和当前等级提示。
- [ ] 实现标准、慢速和重复播放控制。
- [ ] 实现听写反馈、录音回放和跟读自评。
- [ ] 增加“听力实验室”导航。
- [ ] 运行组件测试并确认通过。
- [ ] 提交 `feat: build intensive listening experience`。

### Task 6: 验证与浏览器验收

**Files:**
- Create: `scripts/verify-listening-lab.ts`
- Modify: `package.json`
- Modify: `e2e/nihongo-path.spec.ts`

- [ ] 增加数据库与音频资产验证脚本。
- [ ] 运行完整 Vitest。
- [ ] 运行 MySQL 迁移和听力实验室验证。
- [ ] 运行 TypeScript 和生产构建。
- [ ] 浏览器验证播放、慢速、听写、原文和跟读自评。
- [ ] 在 390x844 检查页面宽度和操作可见性。
- [ ] 提交 `test: verify listening lab workflow`。

## 完成定义

- N5-N1 听力材料均可稳定播放。
- 四步精听和跟读流程完整可用。
- 听写分数、播放次数和跟读状态可持久化。
- 听写与跟读证据进入现有 FSRS。
- 测试、迁移、构建和浏览器验收通过。
