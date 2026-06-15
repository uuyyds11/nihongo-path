# N5 逐音教读实施计划

> **给执行代理：** 必须使用 `subagent-driven-development` 或等价的逐任务执行方式完成本计划，并用复选框跟踪进度。

**目标：** 在现有 N5 发音教练中加入“一个音一个音教”的音拍训练，让学习者能听单音、自动逐音跟读、练习小段合读，再过渡到整段和整句。

**架构：** 继续使用 `lib/curriculum/pronunciation-coach.ts` 作为发音内容唯一来源，为每个口语短语增加有序音拍和合读分组。新增客户端 `MoraCoach` 负责本地假名音频的顺序播放、当前音高亮和错误提示，现有整段音频、录音与自评流程不改动。

**技术栈：** Next.js 15、React 19、TypeScript、Tailwind CSS、原生 HTML Audio、Vitest、Testing Library

---

### 任务 1：扩展逐音教读内容模型

**文件：**
- 修改：`lib/curriculum/pronunciation-coach.ts`
- 修改：`tests/curriculum/pronunciation-coach.test.ts`

- [x] **步骤 1：编写失败测试**

为每个短语断言：

```ts
expect(phrase.morae.length).toBeGreaterThan(1);
expect(phrase.practiceGroups.length).toBeGreaterThan(0);
expect(phrase.practiceGroups.flat()).toEqual(
  phrase.morae.map((_, index) => index),
);
```

并检查每个音拍的 `kana`、`romaji`、`audioKey` 非空，且 `public/audio/kana/<audioKey>.mp3` 存在。

- [x] **步骤 2：运行测试确认失败**

运行：`npm test -- tests/curriculum/pronunciation-coach.test.ts`

预期：因 `morae` 和 `practiceGroups` 尚未定义而失败。

- [x] **步骤 3：补齐模型与三个场景的音拍数据**

新增：

```ts
export interface PronunciationMora {
  kana: string;
  romaji: string;
  audioKey: string;
}

export interface PronunciationPracticeGroup {
  label: string;
  moraIndexes: number[];
}
```

每个短语按实际读音填写音拍；助词 `は` 显示原字，但使用 `wa` 和 `kana-wa`。每个合读分组连续覆盖短语内全部音拍，不重复、不遗漏。

- [x] **步骤 4：运行内容测试**

运行：`npm test -- tests/curriculum/pronunciation-coach.test.ts`

预期：全部通过。

### 任务 2：实现逐音与小段合读组件

**文件：**
- 新建：`components/pronunciation/mora-coach.tsx`
- 修改：`components/pronunciation/phrase-coach.tsx`
- 修改：`tests/components/pronunciation-coach.test.tsx`

- [x] **步骤 1：编写失败组件测试**

断言页面出现：

```ts
screen.getByText("一个音一个音教");
screen.getByRole("button", { name: "开始逐音教读" });
screen.getByRole("button", { name: "播放单音 は ha" });
screen.getByRole("button", { name: "播放小段 はじめ" });
```

点击单音后断言状态区显示 `正在读：は（ha）`；切换短语后断言音拍内容同步更新。

- [x] **步骤 2：运行测试确认失败**

运行：`npm test -- tests/components/pronunciation-coach.test.tsx`

预期：因逐音教读组件尚未渲染而失败。

- [x] **步骤 3：实现最小播放状态机**

`MoraCoach` 使用一个隐藏的原生 `<audio>`：

```ts
type PlaybackRequest = {
  indexes: number[];
  gapMs: number;
  completionLabel: string;
};
```

点击单音时播放一个索引；点击小段时以较短间隔播放该组；点击自动教读时以较长间隔顺序播放全部音拍。`ended` 事件推进队列，当前音以 `aria-current="true"` 和红色边框标识。

- [x] **步骤 4：接入现有短语教练**

在短语详情中先渲染 `MoraCoach`，其后保留现有“整段示范”播放器。切换短语时使用短语 ID 作为组件 `key`，立即停止旧队列并重置高亮。

- [x] **步骤 5：运行组件测试**

运行：`npm test -- tests/components/pronunciation-coach.test.tsx`

预期：全部通过，无未处理的媒体 API 异常。

### 任务 3：回归验证与浏览器检查

**文件：**
- 验证：`lib/curriculum/pronunciation-coach.ts`
- 验证：`components/pronunciation/mora-coach.tsx`
- 验证：`components/pronunciation/phrase-coach.tsx`

- [x] **步骤 1：运行发音相关测试**

运行：

```powershell
npm test -- tests/curriculum/pronunciation-coach.test.ts tests/components/pronunciation-coach.test.tsx
```

预期：全部通过。

- [x] **步骤 2：运行完整测试与构建**

运行：

```powershell
npm test
npm run build
```

预期：测试与生产构建均通过。

- [x] **步骤 3：浏览器验证**

打开 `http://localhost:3000/` 的 N5 口语学习项，检查：

1. 音拍按钮在桌面和窄屏下不重叠。
2. 自动逐音时仅高亮当前音。
3. 单音、小段、整段和录音入口按教学顺序排列。
4. 播放失败提示出现在逐音教读区内。
5. 原有自评提交仍可用。
