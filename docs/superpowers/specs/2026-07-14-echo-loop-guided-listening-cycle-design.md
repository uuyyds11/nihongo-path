# Nihongo Path 八阶听说闭环设计

**日期：** 2026-07-14  
**状态：** 用户已授权连续设计与实施，不再逐段确认

## 1. 目标

借鉴 Echo Loop 的方法，但不复制其代码或视觉，把 Nihongo Path 已有的盲听、精听、跟读、复述和复习能力组织成一个由系统自动推进的材料级闭环。

用户从现有 N5–N1 听力材料进入训练后，只处理当前一步。系统保存阶段和句子断点，完成初学后依次安排当天、D1、D2、D4、D7、D14、D28 复习；完成 D28 后该材料通关。

## 2. 本轮范围

### 包含

- 继续使用现有 N5–N1 课程听力材料和本地 MP3。
- 将现有 `/listening/[knowledgeItemId]` 改造成单阶段连续训练工作台。
- 初学流程：盲听 → 逐句精听 → 跟读 → 复述。
- 复习流程：盲听 → 跟读 → 复述。
- 八阶材料排期：初学、当天巩固、D1、D2、D4、D7、D14、D28。
- 保存当前阶段、当前步骤、精听句子位置和下一次到期时间。
- 仪表盘与今日学习优先显示正在进行或已经到期的材料。
- 复用现有播放、听写、录音回放、跟读自评、输出任务、答案事件和 FSRS。

### 不包含

- 用户上传音频、音频转码和云存储。
- AI 字幕、翻译、语法解析和词典。
- 跨材料难句收藏与语境化词汇闪卡。
- 修改 N5–N1 课程路线或替换现有 FSRS。

这些能力属于后续已确认路线，不与本轮八阶闭环混在同一次修改中。

## 3. 方案与边界

采用“扩展现有听力进度 + 薄编排服务”的方案。

- 路由仍为 `/listening/[knowledgeItemId]`，避免保留两套详情页。
- `listening_progress` 仍是用户与材料当前状态的唯一事实来源。
- 新增 `listening-loop-service`，只负责阶段推进、断点恢复、排期和优先任务查询。
- 原有 `listening-service` 继续负责播放、听写和跟读证据。
- 原有 `output-service` 继续负责复述提交、自评和输出进度。
- 原有 `answer-service` 与 FSRS 不修改；材料级八阶排期和知识点记忆排期各自解决不同问题。

## 4. 用户流程

### 4.1 初学

1. **盲听**
   - 不显示原文。
   - 用户至少完成一次播放，并选择“容易 / 合适 / 困难”。
2. **逐句精听**
   - 显示句子列表、原文和现有慢速播放能力。
   - 保存当前句子位置，刷新后从该句继续。
   - 听写作为可重复的强化动作，现有最佳分数继续保留。
3. **跟读**
   - 复用现有录音、回放和“读稳了 / 还需练习”自评。
4. **复述**
   - 根据 `sourceId` 找到现有 `curriculum_listening` 复述任务。
   - 复用关键词、示例、文本提交和自评。
5. **阶段完成**
   - 写入初学完成历史。
   - 安排四小时后的“当天巩固”。

### 4.2 后续复习

每次到期后，用户完成：盲听 → 跟读 → 复述。复习不再重复逐句精听，避免每一轮都过重。

复述支架逐步减少：

- 当天、D1：显示关键词和目标句型。
- D2、D4：默认隐藏关键词，用户可主动展开。
- D7、D14、D28：默认不显示关键词，提交后才能查看参考表达。

### 4.3 断点与优先级

- 正在进行的材料优先于到期材料。
- 到期材料按 `nextLoopReviewAt` 从早到晚排序。
- 仪表盘把材料任务插入今日队列首位。
- 今日学习页先显示“继续第几阶 / 第几步”，完成或退出后仍可进入原有题目队列。
- 同一用户同一时间可以有多个材料，但每个材料只能有一个当前闭环状态。

## 5. 八阶排期

排期以每一阶实际完成时间为基准，避免用户逾期后连续补做多个已经过期的阶段。

| 当前完成阶段 | 下一阶段 | 间隔 |
| --- | --- | --- |
| 初学 `initial` | 当天巩固 `same_day` | 4 小时 |
| 当天巩固 `same_day` | D1 `day_1` | 20 小时 |
| D1 `day_1` | D2 `day_2` | 1 天 |
| D2 `day_2` | D4 `day_4` | 2 天 |
| D4 `day_4` | D7 `day_7` | 3 天 |
| D7 `day_7` | D14 `day_14` | 7 天 |
| D14 `day_14` | D28 `day_28` | 14 天 |
| D28 `day_28` | 通关 `passed` | 不再排期 |

累计节奏对应约 4 小时、1 天、2 天、4 天、7 天、14 天和 28 天。延迟完成某一阶时，后续间隔从实际完成时间重新计算。

## 6. 状态机

### 6.1 闭环状态

- `not_started`：从未开始。
- `in_progress`：当前阶段正在进行。
- `scheduled`：当前复习阶段已经生成，但未到期或尚未开始。
- `passed`：D28 已完成。

“是否到期”不单独持久化；由 `loopStatus = scheduled` 且 `nextLoopReviewAt <= now` 计算得到。

### 6.2 阶段与步骤

阶段：

- `initial`
- `same_day`
- `day_1`
- `day_2`
- `day_4`
- `day_7`
- `day_14`
- `day_28`

步骤：

- 初学：`blind_listening` → `intensive_listening` → `shadowing` → `retelling`
- 复习：`blind_listening` → `shadowing` → `retelling`

服务端根据当前阶段决定允许的下一步，只接受相邻推进。客户端不提交目标步骤，避免任意跳转。

## 7. 数据模型

### 7.1 扩展 `listening_progress`

新增字段：

- `loopStatus VARCHAR(32) NOT NULL DEFAULT 'not_started'`
- `loopStage VARCHAR(32) NOT NULL DEFAULT 'initial'`
- `loopPhase VARCHAR(32) NOT NULL DEFAULT 'blind_listening'`
- `currentSentenceIndex INT NOT NULL DEFAULT 0`
- `difficultyRating VARCHAR(16) NULL`
- `loopCycle INT NOT NULL DEFAULT 1`
- `loopStageStartedAt DATETIME(3) NULL`
- `nextLoopReviewAt DATETIME(3) NULL`
- `loopCompletedAt DATETIME(3) NULL`

新增索引 `(userId, loopStatus, nextLoopReviewAt)`，用于仪表盘和今日学习查询。

### 7.2 `listening_loop_stage_completions`

记录阶段完成历史：

- `id BIGINT AUTO_INCREMENT`
- `userId`
- `knowledgeItemId`
- `loopCycle`
- `loopStage`
- `completedAt`

唯一键为 `(userId, knowledgeItemId, loopCycle, loopStage)`。详细听写、跟读和输出证据继续保存在现有表中，不重复复制。

### 7.3 `listening_loop_event_keys`

保存闭环写操作的幂等键：

- `idempotencyKey`
- `userId`
- `knowledgeItemId`
- `action`
- `occurredAt`

## 8. 服务与接口

### 8.1 `lib/listening/loop-schedule.ts`

- 定义八阶顺序和间隔。
- 计算下一阶段和到期时间。
- 判断初学与复习各自允许的步骤序列。
- 不访问数据库，可独立单元测试。

### 8.2 `lib/listening/loop-service.ts`

- 加载或创建闭环状态。
- 开始初学或到期阶段。
- 保存精听句子位置。
- 相邻推进当前步骤。
- 完成阶段并创建下一阶排期。
- 查询当前用户最高优先级材料。
- 将听力材料关联到已有复述任务。

### 8.3 Repository

在 `listening-repository.ts` 中增加：

- 带行锁读取进度。
- 初始化闭环进度。
- 保存句子位置。
- 更新阶段、步骤和到期时间。
- 插入阶段完成历史。
- 查询进行中与到期材料。
- 领取闭环幂等键。

### 8.4 API

- 现有 `GET /api/listening/:knowledgeItemId` 返回闭环状态和关联复述任务。
- 新增 `POST /api/listening/:knowledgeItemId/loop`。

请求动作为：

- `start_stage`
- `set_difficulty`
- `set_sentence`
- `advance_phase`

所有写操作要求 `Idempotency-Key`。`advance_phase` 不接收目标阶段，下一状态由服务端计算。

- 新增 `GET /api/listening/priority`，供今日学习加载最高优先级材料。

## 9. 界面组件

现有 `ListeningWorkspace` 改为编排容器，并拆出聚焦组件：

- `ListeningLoopStepper`：八阶阶段和当前步骤。
- `BlindListeningStep`：整段播放与难度自评。
- `IntensiveListeningStep`：原文、句子切换、慢速播放与听写。
- `ShadowingStep`：包裹现有 `ShadowingPanel`。
- `RetellingStep`：复用现有输出提示、提交和自评组件。
- `ListeningLoopSummary`：当前完成证据和下一次到期时间。
- `PriorityListeningCard`：今日学习中的继续入口。

页面一次只渲染当前步骤，顶部固定显示“第几阶、当前第几步、下一次动作”。不新增嵌套卡片，不改变现有黑白红视觉体系。

## 10. 错误与边界处理

- 不存在的材料返回 404。
- 没有关联复述任务时显示配置错误，不允许进入一个无法完成的闭环。
- `set_sentence` 必须在精听步骤，且索引在句子范围内。
- 未到期阶段调用 `start_stage` 返回 409 和准确到期时间。
- 非相邻推进返回 409，并返回服务端当前状态供客户端恢复。
- 重复幂等键不重复推进、不重复写阶段历史。
- 数据库失败时，幂等键、状态推进和阶段历史在同一事务回滚。
- 音频缺失时沿用现有明确错误，不伪装完成。
- 麦克风不可用时沿用手动跟读和自评降级。
- 输出提交失败时停留在复述步骤，不提前排下一阶。
- `currentSentenceIndex` 在材料句子数量变化后自动夹到有效范围。

## 11. 测试与验收

### 单元测试

- 八阶顺序与每个间隔准确。
- 初学和复习步骤序列准确。
- D28 完成后进入 `passed` 且不再排期。
- 逾期完成时从实际完成时间计算下一阶。
- 非相邻推进、非法句子索引和未到期启动被拒绝。

### Repository 与迁移测试

- 新字段、索引、历史表和幂等表存在。
- 行映射正确处理日期、空值和默认状态。
- 优先查询先返回进行中，再返回最早到期。
- 同一阶段重复完成只有一条历史记录。

### API 与组件测试

- 闭环 API 的成功、400、404、409 和重复幂等键路径。
- 工作台只显示当前步骤。
- 刷新后恢复阶段和精听句子。
- 复习阶段不显示逐句精听。
- D2 起关键词默认收起，D7 起提交前不显示参考表达。

### 端到端验收

- 从一条 N5 材料开始并走完初学四步。
- 修改测试时钟后依次完成当天、D1、D2、D4、D7、D14、D28。
- 每一阶在仪表盘和今日学习按正确时间出现。
- D28 完成后显示通关，且不再进入优先任务。
- 390×844 与桌面布局无横向溢出。
- TypeScript 构建通过，现有 Vitest 全部通过。

## 12. 成功标准

用户无需在听力、输出和复习页面之间自行决定下一步；打开系统即可继续当前材料或处理最早到期材料。八阶每一步都有可恢复状态、现有学习证据和明确的下一次时间，D28 完成后闭环真正结束。
