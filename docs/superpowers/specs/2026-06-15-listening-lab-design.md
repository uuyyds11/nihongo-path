# Nihongo Path 第四轮第三阶段：听力实验室与精听跟读设计

**日期：** 2026-06-15  
**状态：** 用户已授权按推荐方案直接实施

## 1. 目标

第三阶段把现有课程中的听力知识项组织成独立训练工作台，解决“有听力文本但缺少稳定音频和训练步骤”的问题。学习者可以从 N5 至 N1 选择材料，依次完成盲听、分段精听、听写核对和跟读自评。训练证据进入现有 FSRS 与掌握度系统，薄弱听力会自然回到今日学习。

## 2. 方案选择

采用“本地音频资产 + 课程听力内容 + 现有学习核心”的方案。

- 不把浏览器语音合成作为标准音源，避免设备、语音包和网络状态导致播放不稳定。
- 不在首版接入外部流媒体或上传任意音频，避免版权、存储和转码范围失控。
- 为课程中的每个 `listening` 知识项生成并保存本地 MP3。
- 播放失败时显示清晰错误，同时保留原文和手动跟读能力。

## 3. 用户流程

导航新增“听力实验室”。列表页按 N5 至 N1 显示课程听力材料，并突出当前学习等级。每个材料显示标题、训练主题、最佳听写分数和最近训练状态。

训练页采用四步流程：

1. **盲听抓主旨**：只显示标题和播放控制，不显示原文。
2. **分段精听**：按句子切分，可重复播放当前句，支持 0.75 倍速。
3. **听写核对**：输入听到的句子，系统按日文字符相似度给出分数和差异提示。
4. **跟读自评**：播放标准音、录制自己的声音并回放，选择“读稳了”或“还需练习”。

完成后显示本次听写平均分、跟读状态和下一步建议。

## 4. 内容与音频

听力目录来自现有 `knowledge_items`：

- `kind = listening`
- 等级来自所属课程。
- 正文优先使用 `content.transcript`，否则使用 `content.example` 或标题。
- 摘要使用 `content.summary` 或 `content.meaning`。
- 关注点使用 `content.focus` 或 `content.listeningFocus`。

每条材料使用确定性路径：

```text
/audio/listening/<knowledgeItemId>.mp3
```

分段训练使用同一音频的整段播放。首版不依赖人工时间轴，而是提供句子文本切换和整段重复；后续可以增加逐句独立音频。

## 5. 听写评分

评分前执行：

- Unicode NFKC 标准化。
- 去除空白和日文常见标点。
- 平假名与片假名统一为平假名。

使用 Levenshtein 距离计算字符相似度：

```text
score = 1 - distance / max(expectedLength, submittedLength)
```

结果分级：

- `0.90-1.00`：听写稳定。
- `0.70-0.89`：基本听懂，仍有漏听。
- `< 0.70`：建议重听并查看原文。

听写分数达到 `0.90` 时，以正确答案写入 `answer_events`；否则按错误写入。原始分数另存进听力进度表，避免把部分正确粗暴丢失。

## 6. 数据模型

### 6.1 `listening_progress`

- `userId`
- `knowledgeItemId`
- `playCount`
- `slowPlayCount`
- `transcriptRevealCount`
- `dictationAttemptCount`
- `dictationBestScore`
- `shadowingAttemptCount`
- `shadowingStatus`：`unseen`、`steady`、`needs_practice`
- `completedSessionCount`
- `lastPracticedAt`
- `updatedAt`

主键为 `(userId, knowledgeItemId)`。

### 6.2 现有学习数据

- 听写使用 `questionType = typed_recall`。
- 跟读使用 `questionType = speaking_self_rating`。
- 两者使用 `phase = free_practice`。
- 音频播放和原文揭示只更新听力进度，不修改 FSRS。

## 7. 模块边界

`lib/listening/catalog.ts`

- 从课程知识项构造听力目录。
- 切分听力正文。
- 生成稳定音频路径。

`lib/listening/dictation.ts`

- 文本标准化。
- Levenshtein 相似度。
- 评分等级和反馈。

`lib/listening/service.ts`

- 加载目录和训练页。
- 记录播放、慢速播放和揭示原文。
- 提交听写和跟读自评。
- 调用现有 `submitAnswer()`。

`lib/db/repositories/listening-repository.ts`

- 映射和更新 `listening_progress`。

## 8. 接口

- `GET /api/listening`
- `GET /api/listening/:knowledgeItemId`
- `POST /api/listening/:knowledgeItemId/event`
- `POST /api/listening/:knowledgeItemId/dictation`
- `POST /api/listening/:knowledgeItemId/shadowing`

写接口要求 `Idempotency-Key`。事件只接受 `play`、`slow_play`、`reveal_transcript` 和 `complete_session`。

## 9. 错误处理

- 不存在或不是听力知识项的 ID 返回 404。
- 空听写、超长听写和非法自评返回 400。
- 重复幂等键不重复更新 FSRS。
- 本地音频缺失时显示“音频资源暂不可用”，不伪装播放成功。
- 麦克风不可用时仍允许手动跟读并提交自评。
- 数据库失败时听写证据和进度更新在同一事务中回滚。

## 10. 验收标准

- N5 至 N1 均至少有可进入的听力材料。
- 所有目录材料引用的本地 MP3 实际存在。
- 学习者能完成盲听、慢速重听、听写评分和跟读自评。
- 刷新后最佳听写分数和跟读状态保留。
- 稳定听写与跟读通过现有学习核心进入 FSRS。
- 390x844 移动端无页面级横向溢出。
