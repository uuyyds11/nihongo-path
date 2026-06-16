# Nihongo Path 第四轮第四阶段：输出训练实验室设计

**日期：** 2026-06-16  
**状态：** 用户已授权按推荐方案直接实施

## 1. 目标

第四阶段把现有的阅读实验室、听力实验室和发音教练继续往前推进，补上“输出”这一环：让学习者不只是看懂、听懂，而是能在真实场景里一步一步说出来、写出来。

首版输出训练实验室聚焦三个问题：

- 学完 N5-N1 内容后，知道意思，但开口和落笔时脑中没有结构。
- 听力和阅读做完后缺少“转成自己的表达”的练习，知识难以真正内化。
- 现有发音练习更偏“跟读”，还缺少场景复述、关键词造句、短写作这种主动输出。

## 2. 方案选择

首版采用“结构化输出训练 + 自评 + 现有 FSRS 证据复用”的方案。

- 不在首版引入开放式 AI 对话、作文自动批改或外部大模型评分，避免成本、稳定性和评分漂移。
- 先用课程内已有知识项、阅读材料、听力材料生成可控提示卡，保证输出训练与当前课程严格对齐。
- 说和写都保留“参考答案 / 关键词 / 发音提示 / 自评”四种支架，避免初学者直接面对空白输入框。
- 输出成绩不建立单独记忆系统，而是借用现有 `typed_recall`、`speaking_self_rating` 与掌握度更新链路进入复习。

## 3. 用户流程

导航新增“输出实验室”。

列表页按 N5-N1 展示场景任务，优先突出当前学习等级。每个任务显示：

- 场景标题
- 训练类型（复述 / 造句 / 短写作）
- 关联技能（阅读 / 听力 / 语法 / 发音）
- 最近完成状态
- 当前建议动作

单个训练任务页采用三步流程：

1. **观察输入**
   - 展示场景说明、关键词、目标句型和一条示例。
   - 如果任务来自阅读或听力材料，可查看原文摘要或播放关联音频。
2. **组织输出**
   - 根据任务类型完成其一：
     - 复述：先口头复述，再用一句中文自检“我是否说出人物、动作、时间”。
     - 造句：围绕指定词汇和句型写出 1-2 句日语。
     - 短写作：完成 2-4 句小段表达。
   - 系统给出关键词检查项和最小完成标准。
3. **对照修正**
   - 查看参考表达、拆句说明和发音/语法提醒。
   - 自评为“稳了 / 基本可以 / 还不稳”。
   - 完成后生成下一步建议：继续输出、回到听力、回到阅读或加入复习。

## 4. 内容模型

输出训练任务来自三类来源：

1. 课程知识项中的 `example`、`meaning`、`focus`
2. 阅读实验室保存的材料与已收藏知识点
3. 听力实验室中的 transcript、summary、listeningFocus

首版输出任务分为三种：

- `retell`: 场景复述
- `sentence_build`: 关键词造句
- `micro_writing`: 短写作

每个任务至少包含：

- `id`
- `level`
- `title`
- `scenario`
- `sourceType`
- `sourceId`
- `taskType`
- `prompt`
- `keywords`
- `targetPatterns`
- `sampleAnswer`
- `coachingNotes`

## 5. 训练规则

### 5.1 复述

- 输入为一段场景摘要或听力内容。
- 用户先口头复述，再进行自评。
- 系统检查是否主动点开了关键词提示、是否查看了参考答案、是否完成录音或手动口头练习确认。

### 5.2 造句

- 给定 1-2 个词和一个句型。
- 用户输入一句或两句日语。
- 系统做轻量文本检查：
  - 输入非空
  - 是否包含至少一个目标关键词
  - 是否达到最小长度
- 通过后写入 `typed_recall` 证据；否则保留为未稳。

### 5.3 短写作

- 围绕真实场景写 2-4 句。
- 首版不做复杂自动评分，只做完成度判断与自评收集。
- 系统更强调“有没有组织出表达”，而不是句句完全正确。

## 6. 数据模型

### 6.1 `output_progress`

- `userId`
- `taskId`
- `level`
- `taskType`
- `sourceType`
- `sourceId`
- `practiceCount`
- `completionCount`
- `hintRevealCount`
- `sampleRevealCount`
- `lastSubmission`
- `lastSelfRating`
- `status`：`new` / `learning` / `steady` / `needs_practice`
- `lastPracticedAt`
- `updatedAt`

主键为 `(userId, taskId)`。

### 6.2 现有学习证据复用

- 造句与短写作的完成提交使用 `questionType = typed_recall`
- 口头复述与开口训练的自评使用 `questionType = speaking_self_rating`
- `phase` 统一使用 `free_practice`
- `hint` 与 `sample` 的查看行为只更新输出进度，不直接更新 FSRS

## 7. 模块边界

`lib/output/catalog.ts`

- 从课程、阅读、听力内容生成输出任务目录
- 负责按等级筛选与分组

`lib/output/service.ts`

- 加载列表页和任务详情
- 记录查看提示、查看参考答案、提交文本、自评结果
- 调用现有 `submitAnswer()`

`lib/output/evaluation.ts`

- 文本最小完成度检查
- 关键词命中与长度判断
- 生成中文反馈

`lib/db/repositories/output-repository.ts`

- 持久化 `output_progress`

## 8. 页面与组件

- `app/output/page.tsx`：输出实验室目录
- `app/output/[taskId]/page.tsx`：训练页
- `components/output/output-library.tsx`
- `components/output/output-workspace.tsx`
- `components/output/output-prompt-card.tsx`
- `components/output/output-submission-panel.tsx`
- `components/output/output-self-rating.tsx`

界面沿用当前阅读/听力实验室的安静工作台样式，不另起一套视觉语言。

## 9. 接口

- `GET /api/output`
- `GET /api/output/:taskId`
- `POST /api/output/:taskId/event`
- `POST /api/output/:taskId/submit`
- `POST /api/output/:taskId/self-rating`

事件首版只接收：

- `reveal_hint`
- `reveal_sample`
- `complete_session`

写接口要求 `Idempotency-Key`。

## 10. 错误处理

- 不存在的任务 ID 返回 404
- 空提交、超长提交、非法自评返回 400
- 重复幂等键不重复写入学习证据
- 数据库存储失败时，输出进度和学习证据在同一事务中回滚
- 用户没有麦克风时，仍允许完成“口头练习后自评”

## 11. 首版验收标准

- N5-N1 均至少有可进入的输出训练任务
- 学习者可完成复述、造句、短写作三类训练中的首批任务
- 提示查看、参考答案查看、提交、自评都能持久化
- 稳定完成的输出训练能进入现有复习闭环
- 390x844 移动端无横向溢出，训练操作在首屏或自然滚动范围内可达
