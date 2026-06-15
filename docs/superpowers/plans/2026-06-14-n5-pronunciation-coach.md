# N5 发音教练实施计划

> **供自动化开发执行：** 按任务顺序逐项实施，每一步使用复选框跟踪；实现过程采用测试先行并在每个独立阶段提交。

**目标：** 将三个现有 N5 口语学习项升级为包含整句示范、慢速跟读、逐段拆读、录音回放和自评重练的发音教练。

**架构：** 以 `lib/curriculum/pronunciation-coach.ts` 作为三个场景的权威内容源，使用项目内本地 MP3 保证稳定播放。资料库与今日学习复用同一个客户端教练组件，今日学习通过现有答案 API 提交 `steady` 或 `needs_practice`，继续沿用掌握度与延迟重试机制。

**技术栈：** Next.js 15、React 19、TypeScript、Tailwind CSS、原生 HTML Audio、MediaRecorder、Vitest、Testing Library

---

### 任务 1：建立发音教练内容模型

**文件：**
- 新建：`lib/curriculum/pronunciation-coach.ts`
- 新建：`tests/curriculum/pronunciation-coach.test.ts`

- [ ] 编写失败测试，验证三个口语项目均有唯一教练定义、句段顺序连续、读音与音频键完整。
- [ ] 运行 `npm test -- tests/curriculum/pronunciation-coach.test.ts`，确认缺少模块导致失败。
- [ ] 定义 `PronunciationCoachDefinition`、`PronunciationPhrase`、三个场景内容及按知识项查询函数。
- [ ] 再次运行聚焦测试并确认通过。
- [ ] 提交 `feat: add n5 pronunciation coach content`。

### 任务 2：生成并验证本地标准音

**文件：**
- 新建：`public/audio/n5/pronunciation/**`
- 修改：`tests/curriculum/pronunciation-coach.test.ts`

- [ ] 为每个场景生成正常速度、慢速和分段 MP3。
- [ ] 在测试中逐一验证音频路径存在且文件非空。
- [ ] 运行 `npm test -- tests/curriculum/pronunciation-coach.test.ts`。
- [ ] 提交 `feat: add n5 pronunciation audio`。

### 任务 3：构建通用发音教练组件

**文件：**
- 新建：`components/pronunciation/n5-audio-player.tsx`
- 新建：`components/pronunciation/phrase-coach.tsx`
- 新建：`components/pronunciation/recording-comparison.tsx`
- 新建：`components/pronunciation/pronunciation-coach.tsx`
- 复用：`components/kana/use-pronunciation-recorder.ts`
- 新建：`tests/components/pronunciation-coach.test.tsx`

- [ ] 编写失败组件测试，覆盖整句、正常/慢速播放器、分段切换、录音降级和自评按钮。
- [ ] 使用原生 `<audio controls>` 构建稳定播放器。
- [ ] 实现分段教读、节奏说明、易错提示和录音回放。
- [ ] 通过回调暴露 `steady` 与 `needs_practice`，保持组件不依赖具体页面。
- [ ] 运行组件聚焦测试并提交 `feat: build pronunciation coach`。

### 任务 4：接入资料库主题页

**文件：**
- 修改：`components/library/topic-detail.tsx`
- 新建：`components/library/speaking-coach-section.tsx`
- 修改：`tests/components/pronunciation-coach.test.tsx`

- [ ] 为口语学习项加入“发音教练”区域，其他知识项保持现状。
- [ ] 从知识项 ID 查询教练定义并展示完整练习流程。
- [ ] 无定义时显示明确的不可用说明。
- [ ] 运行组件测试并提交 `feat: teach n5 pronunciation in library`。

### 任务 5：接入今日学习会话

**文件：**
- 修改：`lib/curriculum/helpers.ts`
- 修改：`components/learning/session-question-card.tsx`
- 修改：`components/learning/session-shell.tsx`
- 修改：`tests/learning/answer-evaluation.test.ts`
- 修改：`tests/learning/session-retry.test.ts`

- [ ] 更新口语模板提示与规范答案，将 `steady` 作为正确答案。
- [ ] 在 `speaking_self_rating` 任务中渲染发音教练，移除普通文本输入框。
- [ ] 将“读稳了”提交为 `steady`，“还要练”提交为 `needs_practice`。
- [ ] 验证“还要练”产生错误证据并使用现有延迟重试。
- [ ] 运行学习服务与重试测试并提交 `feat: coach pronunciation in daily sessions`。

### 任务 6：完整验证

**文件：**
- 修改：`package.json`（仅在需要新增验证命令时）

- [ ] 运行全部单元测试。
- [ ] 运行 TypeScript 检查。
- [ ] 运行生产构建。
- [ ] 在应用内浏览器验收三个资料库主题和今日学习口语任务。
- [ ] 检查桌面与窄屏布局、音频文件加载、无麦克风降级和自评流程。
- [ ] 提交 `test: verify n5 pronunciation coach end to end`。

