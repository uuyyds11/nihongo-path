# N5 听说闭环实施计划

**目标：** 按 `2026-07-14-n5-listening-speaking-loop-design.md` 实现三套 N5 场景的盲听、精听、跟读、复述与总结闭环，并让今日学习和课程库共享进度。

**范围约束：** 仅支持已存在的三套 N5 口语素材；录音只保留在浏览器本地；不引入 ASR、发音评分、新复习算法或 N4-N1 改造。

## 成功标准

1. 三套 N5 场景均可从 `/listening/[knowledgeItemId]` 完成四阶段训练。
2. 服务端严格校验阶段证据，只允许向前推进一阶段；重复请求幂等，回看不倒退进度。
3. 今日学习与课程库使用同一条 `(userId, knowledgeItemId)` 进度；今日最终评价只提交一次原有会话答案。
4. 刷新后恢复当前阶段、短句位置和已完成证据；损坏 JSON 不会意外解锁。
5. 定向测试、TypeScript、全量 Vitest、生产构建以及桌面/移动端浏览器检查全部通过。

## 任务 1：领域状态机与深模块接口

**文件：**
- 新增 `lib/learning/listening-lesson.ts`
- 新增 `tests/learning/listening-lesson.test.ts`

1. RED：为初始阶段、动作范围、阶段门禁、单步前进、不倒退、幂等、非法素材和损坏 JSON 编写行为测试。
2. GREEN：实现阶段、证据和动作类型，以及纯状态转换；保持公开接口最小。
3. 验证：`npx vitest run tests/learning/listening-lesson.test.ts`。

## 任务 2：迁移、仓储与课程服务

**文件：**
- 新增 `lib/db/migrations/20260714-listening-lesson-progress.ts`
- 修改 `lib/db/migrations/index.ts`
- 新增 `lib/db/repositories/listening-lesson-repository.ts`
- 新增 `lib/learning/listening-lesson-service.ts`
- 新增 `tests/db/listening-lesson-migration-shape.test.ts`
- 新增 `tests/learning/listening-lesson-service.test.ts`

1. RED：先测试迁移结构、仓储映射、共享进度、短句保存、过期动作和幂等完成。
2. GREEN：创建复合主键进度表；服务模块负责读取、动作记录、完成阶段和完成课程，事务内保存权威状态。
3. 验证：运行新增数据库与服务测试，并执行 TypeScript 检查。

## 任务 3：听说课程接口

**文件：**
- 新增 `app/api/listening/[knowledgeItemId]/route.ts`
- 新增 `app/api/listening/[knowledgeItemId]/action/route.ts`
- 新增 `app/api/listening/[knowledgeItemId]/complete-stage/route.ts`
- 新增 `app/api/listening/[knowledgeItemId]/complete/route.ts`
- 新增 `tests/api/listening-routes.test.ts`

1. RED：覆盖读取、非法参数、动作、阶段完成、最终评价和错误状态码。
2. GREEN：路由只解析输入并调用课程模块，不在路由中拼装状态转换。
3. 验证：`npx vitest run tests/api/listening-routes.test.ts`。

## 任务 4：四阶段课程界面

**文件：**
- 新增 `app/listening/[knowledgeItemId]/page.tsx`
- 新增 `components/listening/listening-lesson-flow.tsx`
- 新增 `components/listening/listening-stage-progress.tsx`
- 新增 `components/listening/blind-listening-stage.tsx`
- 新增 `components/listening/intensive-listening-stage.tsx`
- 新增 `components/listening/shadowing-stage.tsx`
- 新增 `components/listening/retelling-stage.tsx`
- 新增 `components/listening/listening-lesson-summary.tsx`
- 修改 `components/pronunciation/n5-audio-player.tsx`
- 新增 `tests/components/listening-lesson-flow.test.tsx`

1. RED：测试盲听隐藏答案、精听逐句证据、无麦克风跟读、复述提示、禁用原因和保存重试。
2. GREEN：实现稳定顶部进度、单一训练面板和底部动作区；播放结束才记录证据，播放错误后才允许明确跳过。
3. 验证：组件测试、TypeScript 与无障碍交互检查。

## 任务 5：今日学习与课程库入口

**文件：**
- 修改 `components/learning/session-question-card.tsx`
- 修改 `components/library/topic-detail.tsx`
- 按需修改今日学习测试和课程库测试

1. RED：测试口语任务跳转携带 `sessionId`/`taskId`，课程库跳转不携带会话上下文。
2. GREEN：两个入口均进入同一路由；总结页的今日评价复用 `/api/session/answer` 和幂等键，课程库只更新听说进度。
3. 验证：入口测试及三个场景的完整路径。

## 任务 6：系统验收与提交

1. 运行新增定向测试与受影响旧测试。
2. 运行 `npx tsc --noEmit`、`npm test`、`npm run build`。
3. 启动本地服务，用桌面和移动端视口检查四阶段、刷新恢复、错误提示和回看。
4. 对照设计文档逐项审查，只修复本任务引入的问题。
5. 仅提交本计划及听说闭环相关文件，不纳入工作区原有未提交改动。
