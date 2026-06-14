# N4 首轮完整学习闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 Next.js 与 MySQL 学习系统中交付三个可解锁、可学习、可复习、可追踪并带慢速教读的 N4 主题。

**Architecture:** 继续复用现有 `Course -> Topic -> Lesson -> Knowledge item -> Question template` 内容模型和 FSRS 学习状态。新增 N4 课程目录与三个主题，通过纯领域函数计算课程解锁状态，由仓储查询选择最早可学习课节，再让资料库、路线和发音教练消费统一的课程元数据。

**Tech Stack:** Next.js 15、React 19、TypeScript、MySQL 8、mysql2、Vitest、Testing Library、Playwright、Tailwind CSS 4、ts-fsrs

---

## 文件结构

### 新建文件

- `lib/curriculum/topics/n4/verb-forms.ts`：动词变化与动作连接主题。
- `lib/curriculum/topics/n4/experiences-plans.ts`：经历、想法与计划主题。
- `lib/curriculum/topics/n4/requests-rules.ts`：请求、许可与生活规则主题。
- `lib/learning/course-unlock.ts`：纯函数形式的课程与主题解锁规则。
- `lib/db/migrations/20260614-n4-curriculum.ts`：记录 N4 课程版本迁移。
- `tests/curriculum/n4-verb-forms.test.ts`：主题一内容测试。
- `tests/curriculum/n4-experiences-plans.test.ts`：主题二内容测试。
- `tests/curriculum/n4-requests-rules.test.ts`：主题三内容测试。
- `tests/learning/course-unlock.test.ts`：解锁规则单元测试。
- `tests/db/n4-curriculum-migration-shape.test.ts`：迁移形状测试。
- `scripts/verify-n4-curriculum.ts`：真实 MySQL 内容验证脚本。

### 修改文件

- `lib/curriculum/types.ts`：允许 `course-n4`，增加课程元数据类型。
- `lib/curriculum/index.ts`：导出 N5、N4 和完整课程集合。
- `lib/curriculum/validate.ts`：校验课程编号、前置主题和 N4 内容质量。
- `lib/curriculum/pronunciation-coach.ts`：增加 N4 教读定义并使用等级感知音频路径。
- `lib/db/seed.ts`：幂等写入 N4 课程与内容。
- `lib/db/migrations/index.ts`：注册 N4 迁移。
- `lib/db/repositories/curriculum-repository.ts`：返回课程归属、跨课程进度和可学习课节。
- `lib/learning/route-progress.ts`：将 N4 主题加入证据路线。
- `lib/learning/session-service.ts`：只向规划器提供已解锁的新课。
- `lib/app-data.ts`：组合课程目录与路线解锁数据。
- `components/library/topic-overview.tsx`：按 N5、N4 分组显示课程与锁定状态。
- `components/library/topic-detail.tsx`：显示真实等级并接入通用发音教练。
- `components/pronunciation/pronunciation-coach.tsx`：移除 N5 专用可访问名称。
- `components/pronunciation/n5-audio-player.tsx`：改为课程通用音频播放器命名和路径输入。
- `components/dashboard/route-map.tsx`：显示 N4 主题节点和锁定原因。
- `app/library/page.tsx`：更新资料库标题与数据属性。
- `tests/curriculum/catalog.test.ts`：验证 N4 目录与全局 ID。
- `tests/curriculum/validation.test.ts`：验证 N4 质量规则。
- `tests/db/curriculum-seed.test.ts`：验证 N4 幂等种子。
- `tests/db/curriculum-repository.test.ts`：验证课程映射。
- `tests/learning/route-progress.test.ts`：验证 N4 路线状态。
- `tests/learning/session-service.test.ts`：验证锁定等级不会产生新课。
- `tests/components/pronunciation-coach.test.tsx`：验证 N4 教读。
- `package.json`：增加 N4 数据库验证命令。

## 内容 ID 约定

三个主题使用以下稳定 ID，后续不得因文案调整而重命名：

| 主题 | 主题 ID | 主题代码 | 前置主题 |
| --- | --- | --- | --- |
| 动词变化与动作连接 | `topic-n4-verb-forms` | `n4-verb-forms` | `topic-family-daily-life` |
| 经历、想法与计划 | `topic-n4-experiences-plans` | `n4-experiences-plans` | `topic-n4-verb-forms` |
| 请求、许可与生活规则 | `topic-n4-requests-rules` | `n4-requests-rules` | `topic-n4-experiences-plans` |

---

### Task 1: 扩展课程类型和目录

**Files:**
- Modify: `lib/curriculum/types.ts`
- Modify: `lib/curriculum/index.ts`
- Modify: `tests/curriculum/validation.test.ts`

- [ ] **Step 1: 写入失败的课程类型测试**

在 `tests/curriculum/validation.test.ts` 增加 `course-n4` 类型用例：

```ts
it("accepts an N4 topic course identifier", () => {
  const topic = validTopic();
  topic.topic.courseId = "course-n4";
  expect(validateCurriculum([topic])).toEqual([]);
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/curriculum/catalog.test.ts tests/curriculum/validation.test.ts
```

Expected: TypeScript 编译失败，`course-n4` 不满足当前 `courseId` 类型。

- [ ] **Step 3: 扩展课程类型**

在 `lib/curriculum/types.ts` 增加：

```ts
export type CurriculumCourseId = "course-n5" | "course-n4";
export type CurriculumCourseCode = "n5" | "n4";

export interface CurriculumCourseDefinition {
  id: CurriculumCourseId;
  code: CurriculumCourseCode;
  title: string;
  description: string;
  targetLevel: "N5" | "N4";
  orderIndex: number;
}
```

将主题中的课程字段改为：

```ts
courseId: CurriculumCourseId;
```

- [ ] **Step 4: 建立课程目录导出边界**

在 `lib/curriculum/index.ts` 先导出课程元数据，N4 主题目录在 Task 4 三个主题均存在后加入：

```ts
export const curriculumCourses = [
  {
    id: "course-n5",
    code: "n5",
    title: "JLPT N5",
    description: "基础词汇、语法和日常表达",
    targetLevel: "N5",
    orderIndex: 1,
  },
  {
    id: "course-n4",
    code: "n4",
    title: "JLPT N4",
    description: "基础日语向日常理解与表达进阶",
    targetLevel: "N4",
    orderIndex: 2,
  },
] as const satisfies readonly CurriculumCourseDefinition[];

```

- [ ] **Step 5: 运行类型与目录测试**

Run:

```powershell
npm test -- tests/curriculum/catalog.test.ts tests/curriculum/validation.test.ts
```

Expected: PASS。

- [ ] **Step 6: 提交**

```powershell
git add lib/curriculum/types.ts lib/curriculum/index.ts tests/curriculum/validation.test.ts
git commit -m "feat: add n4 curriculum catalog"
```

---

### Task 2: 实现“动词变化与动作连接”主题

**Files:**
- Create: `lib/curriculum/topics/n4/verb-forms.ts`
- Create: `tests/curriculum/n4-verb-forms.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] **Step 1: 写入失败的主题测试**

```ts
import { describe, expect, it } from "vitest";
import { verbFormsTopic } from "@/lib/curriculum/topics/n4/verb-forms";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("N4 verb forms topic", () => {
  it("contains three ordered lessons and passes validation", () => {
    expect(verbFormsTopic.topic).toMatchObject({
      id: "topic-n4-verb-forms",
      courseId: "course-n4",
      orderIndex: 1,
      prerequisiteTopicId: "topic-family-daily-life",
    });
    expect(verbFormsTopic.lessons.map((lesson) => lesson.code)).toEqual([
      "verb-groups",
      "te-form",
      "past-negative",
    ]);
    expect(validateCurriculum([verbFormsTopic])).toEqual([]);
  });

  it("covers vocabulary, grammar, listening, and speaking", () => {
    expect(new Set(verbFormsTopic.knowledgeItems.map((item) => item.kind))).toEqual(
      new Set(["vocabulary", "grammar", "listening", "speaking"]),
    );
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/curriculum/n4-verb-forms.test.ts
```

Expected: FAIL，提示主题模块不存在。

- [ ] **Step 3: 创建主题内容**

使用现有 `curriculumItem()` 和 `lesson()`，创建以下 12 个知识项：

| ID | 类型 | 标题 | 读音/结构 | 中文含义 |
| --- | --- | --- | --- | --- |
| `word-kaku-n4` | vocabulary | 書く | かく | 写 |
| `word-yomu-n4` | vocabulary | 読む | よむ | 读 |
| `word-taberu-n4` | vocabulary | 食べる | たべる | 吃 |
| `word-suru-n4` | vocabulary | する | する | 做 |
| `grammar-verb-groups-n4` | grammar | 动词分组 | 五段・一段・不规则 | 根据变化方式区分动词 |
| `grammar-dictionary-form-n4` | grammar | 辞书形 | Vる | 动词的基本形式 |
| `grammar-te-form-sequence-n4` | grammar | ～て、～ます | Vて、Vます | 连接连续动作 |
| `grammar-ta-form-n4` | grammar | ～た | Vた | 表达过去或完成 |
| `grammar-nai-form-n4` | grammar | ～ない | Vない | 表达否定 |
| `listening-morning-sequence-n4` | listening | 朝の行動 | あさのこうどう | 听懂早晨动作顺序 |
| `speaking-daily-sequence-n4` | speaking | 每日动作跟读 | おきて、あさごはんをたべます | 起床后吃早饭 |
| `speaking-past-negative-n4` | speaking | 昨日做了什么 | きのうはテレビをみませんでした | 昨天没有看电视 |

三个课节分别使用这些知识项：

```ts
const lessons = [
  lesson(topicId, "verb-groups", "动词分组与辞书形", "识别三类动词并理解辞书形。", 1, [
    "word-kaku-n4",
    "word-yomu-n4",
    "word-taberu-n4",
    "word-suru-n4",
    "grammar-verb-groups-n4",
    "grammar-dictionary-form-n4",
  ]),
  lesson(topicId, "te-form", "て形与动作连接", "使用て形连接连续动作。", 2, [
    "grammar-te-form-sequence-n4",
    "listening-morning-sequence-n4",
    "speaking-daily-sequence-n4",
  ]),
  lesson(topicId, "past-negative", "た形与ない形", "表达已经发生和没有发生的动作。", 3, [
    "grammar-ta-form-n4",
    "grammar-nai-form-n4",
    "speaking-past-negative-n4",
  ]),
];
```

加入易混关系：

```ts
const confusionLinks = [
  {
    id: "confusion-n4-verb-groups",
    sourceKnowledgeItemId: "grammar-verb-groups-n4",
    targetKnowledgeItemId: "grammar-dictionary-form-n4",
    reason: "动词分组决定后续变化方式。",
    contrast: "不要只根据结尾是「る」就判断为一段动词，例如「帰る」属于五段动词。",
  },
  {
    id: "confusion-n4-ta-nai",
    sourceKnowledgeItemId: "grammar-ta-form-n4",
    targetKnowledgeItemId: "grammar-nai-form-n4",
    reason: "两者分别表达过去完成和否定。",
    contrast: "「食べた」是吃了；「食べない」是不吃。",
  },
];
```

- [ ] **Step 4: 运行主题测试**

Run:

```powershell
npm test -- tests/curriculum/n4-verb-forms.test.ts tests/curriculum/catalog.test.ts
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add lib/curriculum/topics/n4/verb-forms.ts lib/curriculum/index.ts tests/curriculum/n4-verb-forms.test.ts
git commit -m "feat: add n4 verb forms topic"
```

---

### Task 3: 实现“经历、想法与计划”主题

**Files:**
- Create: `lib/curriculum/topics/n4/experiences-plans.ts`
- Create: `tests/curriculum/n4-experiences-plans.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] **Step 1: 写入失败的主题测试**

```ts
describe("N4 experiences and plans topic", () => {
  it("depends on verb forms and exposes three lessons", () => {
    expect(experiencesPlansTopic.topic).toMatchObject({
      courseId: "course-n4",
      orderIndex: 2,
      prerequisiteTopicId: "topic-n4-verb-forms",
    });
    expect(experiencesPlansTopic.lessons).toHaveLength(3);
    expect(validateCurriculum([experiencesPlansTopic])).toEqual([]);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/curriculum/n4-experiences-plans.test.ts
```

Expected: FAIL，提示模块不存在。

- [ ] **Step 3: 创建主题内容**

创建以下 11 个知识项：

| ID | 类型 | 标题 | 示例 |
| --- | --- | --- | --- |
| `word-ryokou-n4` | vocabulary | 旅行 | 日本へ旅行したことがあります。 |
| `word-keiken-n4` | vocabulary | 経験 | いい経験になりました。 |
| `word-raishuu-n4` | vocabulary | 来週 | 来週、京都へ行きます。 |
| `grammar-ta-koto-ga-aru-n4` | grammar | ～たことがある | 富士山に登ったことがあります。 |
| `grammar-to-omou-n4` | grammar | ～と思う | この本はおもしろいと思います。 |
| `grammar-tsumori-n4` | grammar | ～つもりだ | 来年、日本語を勉強するつもりです。 |
| `grammar-yotei-n4` | grammar | ～予定だ | 会議は三時に始まる予定です。 |
| `listening-travel-experience-n4` | listening | 旅行经历 | 京都へ行ったことがありますか。 |
| `listening-weekend-plan-n4` | listening | 周末计划 | 日曜日は友達と映画を見る予定です。 |
| `speaking-experience-answer-n4` | speaking | 回答经历 | はい、一度行ったことがあります。 |
| `speaking-future-plan-n4` | speaking | 说明计划 | 来週、京都へ行くつもりです。 |

课节代码依次为 `experience`、`opinion`、`plans`。加入 `～つもりだ` 与 `～予定だ` 的易混关系，明确前者偏个人意志，后者偏已经确定的安排。

- [ ] **Step 4: 运行主题与全目录测试**

Run:

```powershell
npm test -- tests/curriculum/n4-experiences-plans.test.ts tests/curriculum/catalog.test.ts
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add lib/curriculum/topics/n4/experiences-plans.ts lib/curriculum/index.ts tests/curriculum/n4-experiences-plans.test.ts
git commit -m "feat: add n4 experiences and plans topic"
```

---

### Task 4: 实现“请求、许可与生活规则”主题

**Files:**
- Create: `lib/curriculum/topics/n4/requests-rules.ts`
- Create: `tests/curriculum/n4-requests-rules.test.ts`
- Modify: `lib/curriculum/index.ts`

- [ ] **Step 1: 写入失败的主题测试**

```ts
describe("N4 requests and rules topic", () => {
  it("depends on experiences and covers permission contrasts", () => {
    expect(requestsRulesTopic.topic.prerequisiteTopicId).toBe(
      "topic-n4-experiences-plans",
    );
    expect(requestsRulesTopic.confusionLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceKnowledgeItemId: "grammar-temo-ii-n4",
          targetKnowledgeItemId: "grammar-tewa-ikenai-n4",
        }),
      ]),
    );
    expect(validateCurriculum([requestsRulesTopic])).toEqual([]);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/curriculum/n4-requests-rules.test.ts
```

Expected: FAIL，提示模块不存在。

- [ ] **Step 3: 创建主题内容**

创建以下 12 个知识项：

| ID | 类型 | 标题 | 示例 |
| --- | --- | --- | --- |
| `word-kashite-n4` | vocabulary | 貸して | ペンを貸してください。 |
| `word-shashin-n4` | vocabulary | 写真 | ここで写真を撮ってもいいですか。 |
| `word-gomi-n4` | vocabulary | ごみ | ごみはここに捨ててください。 |
| `grammar-te-kudasai-n4` | grammar | ～てください | 名前を書いてください。 |
| `grammar-naide-kudasai-n4` | grammar | ～ないでください | ここで話さないでください。 |
| `grammar-temo-ii-n4` | grammar | ～てもいい | 入ってもいいです。 |
| `grammar-tewa-ikenai-n4` | grammar | ～てはいけない | ここで写真を撮ってはいけません。 |
| `grammar-nakereba-naranai-n4` | grammar | ～なければならない | 宿題をしなければなりません。 |
| `grammar-nakutemo-ii-n4` | grammar | ～なくてもいい | 明日は来なくてもいいです。 |
| `listening-facility-rules-n4` | listening | 设施规则 | この部屋では食べてはいけません。 |
| `speaking-ask-permission-n4` | speaking | 询问许可 | ここに座ってもいいですか。 |
| `speaking-explain-obligation-n4` | speaking | 说明义务 | 九時までに帰らなければなりません。 |

课节代码依次为 `requests`、`permission`、`obligation`。加入以下两组易混关系：

```ts
[
  ["grammar-temo-ii-n4", "grammar-tewa-ikenai-n4", "可以与禁止"],
  ["grammar-nakereba-naranai-n4", "grammar-nakutemo-ii-n4", "必须与不必"],
]
```

- [ ] **Step 4: 运行全部课程测试**

在 `lib/curriculum/index.ts` 加入：

```ts
export const n4Curriculum = [
  verbFormsTopic,
  experiencesPlansTopic,
  requestsRulesTopic,
] as const;

export const allCurriculum = [...n5Curriculum, ...n4Curriculum] as const;
```

在 `tests/curriculum/catalog.test.ts` 加入：

```ts
it("exports N4 topics in route order", () => {
  expect(n4Curriculum.map((definition) => definition.topic.code)).toEqual([
    "n4-verb-forms",
    "n4-experiences-plans",
    "n4-requests-rules",
  ]);
});

it("has globally unique identifiers across N5 and N4", () => {
  expect(validateCurriculum([...allCurriculum])).toEqual([]);
});

it("resolves every topic prerequisite", () => {
  const topicIds = new Set([
    "topic-kana-foundation",
    ...allCurriculum.map((definition) => definition.topic.id),
  ]);
  for (const definition of allCurriculum) {
    const prerequisite = definition.topic.prerequisiteTopicId;
    expect(prerequisite === null || topicIds.has(prerequisite)).toBe(true);
  }
});
```

Run:

```powershell
npm test -- tests/curriculum
```

Expected: 所有课程测试 PASS。

- [ ] **Step 5: 提交**

```powershell
git add lib/curriculum/topics/n4/requests-rules.ts lib/curriculum/index.ts tests/curriculum/n4-requests-rules.test.ts tests/curriculum/catalog.test.ts
git commit -m "feat: add n4 requests and rules topic"
```

---

### Task 5: 增加 N4 内容质量校验、种子与 MySQL 验证

**Files:**
- Modify: `lib/curriculum/validate.ts`
- Modify: `lib/db/seed.ts`
- Create: `lib/db/migrations/20260614-n4-curriculum.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `tests/db/n4-curriculum-migration-shape.test.ts`
- Modify: `tests/db/curriculum-seed.test.ts`
- Create: `scripts/verify-n4-curriculum.ts`
- Modify: `package.json`

- [ ] **Step 1: 写入失败的质量校验测试**

在 `tests/curriculum/validation.test.ts` 增加：

```ts
it("requires N4 grammar metadata", () => {
  const topic = validTopic();
  topic.topic.courseId = "course-n4";
  topic.knowledgeItems[0] = {
    ...topic.knowledgeItems[0],
    kind: "grammar",
    primarySkill: "grammar",
    content: { meaning: "测试语法" },
  };
  expect(validateCurriculum([topic])).toContainEqual(
    expect.objectContaining({
      code: "missing_grammar_metadata",
      id: "word-test",
    }),
  );
});
```

扩展 `CurriculumValidationCode`：

```ts
| "missing_grammar_metadata"
| "missing_audio_metadata";
```

- [ ] **Step 2: 实现 N4 内容质量校验**

在 `validateTopic()` 中对 N4 项目执行：

```ts
if (definition.topic.courseId === "course-n4") {
  for (const item of definition.knowledgeItems) {
    if (
      item.kind === "grammar" &&
      (!item.content.pattern ||
        !item.content.connection ||
        !item.content.commonMistake)
    ) {
      addIssue(
        issues,
        "missing_grammar_metadata",
        item.id,
        "N4 grammar requires pattern, connection, and commonMistake.",
      );
    }
    if (
      (item.kind === "listening" || item.kind === "speaking") &&
      (!item.content.reading || !item.content.example)
    ) {
      addIssue(
        issues,
        "missing_audio_metadata",
        item.id,
        "N4 audio content requires reading and example text.",
      );
    }
  }
}
```

跨主题前置关系由 `tests/curriculum/catalog.test.ts` 使用完整课程集合统一校验，单主题校验不把合法的外部前置误报为断链。

- [ ] **Step 3: 写入失败的种子和迁移测试**

```ts
it("writes the N4 course and every N4 topic", async () => {
  await seedN4Curriculum(db);
  const sql = calls.map((call) => call.sql).join("\n");
  expect(sql).toContain("INSERT INTO courses");
  expect(calls.some((call) => call.params.includes("course-n4"))).toBe(true);
  expect(calls.filter((call) => call.sql.includes("INSERT INTO topics"))).toHaveLength(3);
});
```

迁移形状测试验证：

```ts
expect(n4CurriculumMigration.id).toBe("20260614-n4-curriculum");
expect(n4CurriculumMigration.statements).toContain(
  "SELECT 1 /* N4 curriculum content is seeded by seedDatabase */",
);
```

- [ ] **Step 4: 实现幂等 N4 种子**

抽取通用函数：

```ts
async function seedCurriculumTopics(
  db: Pool,
  definitions: readonly CurriculumTopicDefinition[],
): Promise<void>
```

然后提供：

```ts
export async function seedN5Curriculum(db: Pool) {
  assertValidCurriculum([...n5Curriculum]);
  await seedCurriculumTopics(db, n5Curriculum);
}

export async function seedN4Curriculum(db: Pool) {
  assertValidCurriculum([...allCurriculum]);
  await upsertCourse(db, curriculumCourses[1]);
  await seedCurriculumTopics(db, n4Curriculum);
}
```

`seedDatabase()` 按顺序调用 `seedLearningCore()`、`seedN5Curriculum()`、`seedN4Curriculum()`。

- [ ] **Step 5: 注册迁移和验证命令**

`lib/db/migrations/20260614-n4-curriculum.ts`：

```ts
export const n4CurriculumMigration = {
  id: "20260614-n4-curriculum",
  statements: [
    "SELECT 1 /* N4 curriculum content is seeded by seedDatabase */",
  ],
} as const;
```

`package.json`：

```json
"db:verify:n4-curriculum": "\"E:\\env\\nodejs\\node.exe\" node_modules/tsx/dist/cli.mjs scripts/verify-n4-curriculum.ts"
```

验证脚本连接真实 MySQL 后断言：

```ts
assert.equal(courseCount, 1);
assert.equal(topicCount, 3);
assert.equal(lessonCount, 9);
assert.ok(itemCount >= 35);
assert.equal(invalidTemplateCount, 0);
```

- [ ] **Step 6: 运行课程、种子和迁移测试**

Run:

```powershell
npm test -- tests/curriculum tests/db/curriculum-seed.test.ts tests/db/n4-curriculum-migration-shape.test.ts tests/db/migration-runner.test.ts
```

Expected: PASS。

- [ ] **Step 7: 提交**

```powershell
git add lib/curriculum/validate.ts lib/db/seed.ts lib/db/migrations/20260614-n4-curriculum.ts lib/db/migrations/index.ts tests/curriculum/validation.test.ts tests/db/curriculum-seed.test.ts tests/db/n4-curriculum-migration-shape.test.ts scripts/verify-n4-curriculum.ts package.json
git commit -m "feat: seed and validate n4 curriculum"
```

---

### Task 6: 实现课程和主题解锁领域逻辑

**Files:**
- Create: `lib/learning/course-unlock.ts`
- Create: `tests/learning/course-unlock.test.ts`
- Modify: `lib/learning/route-progress.ts`
- Modify: `tests/learning/route-progress.test.ts`

- [ ] **Step 1: 写入失败的解锁测试**

```ts
import {
  buildCourseUnlockState,
  type CourseTopicEvidence,
} from "@/lib/learning/course-unlock";

const complete = (
  courseCode: "n5" | "n4",
  code: string,
  orderIndex: number,
): CourseTopicEvidence => ({
  courseCode,
  code,
  orderIndex,
  itemCount: 10,
  startedItemCount: 10,
  completedItemCount: 10,
});

it("keeps N4 locked until every N5 topic is complete", () => {
  const state = buildCourseUnlockState({
    kanaComplete: true,
    topics: [
      complete("n5", "greetings-self-introduction", 1),
      complete("n5", "numbers-time", 2),
      { ...complete("n5", "family-daily-life", 3), completedItemCount: 9 },
      complete("n4", "n4-verb-forms", 1),
    ],
  });
  expect(state.n4Unlocked).toBe(false);
  expect(state.topicStates["n4-verb-forms"]).toBe("locked");
});

it("unlocks the first N4 topic after N5 completion", () => {
  const state = buildCourseUnlockState({
    kanaComplete: true,
    topics: [
      complete("n5", "greetings-self-introduction", 1),
      complete("n5", "numbers-time", 2),
      complete("n5", "family-daily-life", 3),
      { ...complete("n4", "n4-verb-forms", 1), startedItemCount: 0, completedItemCount: 0 },
      { ...complete("n4", "n4-experiences-plans", 2), startedItemCount: 0, completedItemCount: 0 },
    ],
  });
  expect(state.n4Unlocked).toBe(true);
  expect(state.topicStates["n4-verb-forms"]).toBe("current");
  expect(state.topicStates["n4-experiences-plans"]).toBe("locked");
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/learning/course-unlock.test.ts
```

Expected: FAIL，提示模块不存在。

- [ ] **Step 3: 实现纯领域函数**

`lib/learning/course-unlock.ts` 导出：

```ts
export type CurriculumCourseCode = "n5" | "n4";
export type UnlockTopicState = "completed" | "current" | "in_progress" | "locked";

export interface CourseTopicEvidence {
  courseCode: CurriculumCourseCode;
  code: string;
  orderIndex: number;
  itemCount: number;
  startedItemCount: number;
  completedItemCount: number;
}

export function isTopicComplete(topic: CourseTopicEvidence): boolean {
  return topic.itemCount > 0 && topic.completedItemCount === topic.itemCount;
}

export function buildCourseUnlockState(input: {
  kanaComplete: boolean;
  topics: CourseTopicEvidence[];
}) {
  const n5 = input.topics.filter((topic) => topic.courseCode === "n5");
  const n4 = input.topics
    .filter((topic) => topic.courseCode === "n4")
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const n4Unlocked =
    input.kanaComplete &&
    n5.length > 0 &&
    n5.every(isTopicComplete);
  const topicStates: Record<string, UnlockTopicState> = {};
  let previousComplete = n4Unlocked;

  for (const topic of n4) {
    const complete = isTopicComplete(topic);
    topicStates[topic.code] = complete
      ? "completed"
      : previousComplete
        ? topic.startedItemCount > 0
          ? "in_progress"
          : "current"
        : "locked";
    previousComplete = previousComplete && complete;
  }

  return { n4Unlocked, topicStates };
}
```

- [ ] **Step 4: 接入路线构建**

将 `TopicProgressEvidence` 增加 `courseCode`，让 `buildEvidenceBackedRoute()`：

1. 先构建五十音和 N5 主题。
2. 调用 `buildCourseUnlockState()`。
3. 将三个 N4 主题按真实状态加入路线。
4. 仅保留 N3、N2、N1 三个未来锁定节点。

锁定 N4 主题不提供 `href`；当前、学习中和已完成主题提供 `/library/<topicCode>`。

- [ ] **Step 5: 运行领域测试**

Run:

```powershell
npm test -- tests/learning/course-unlock.test.ts tests/learning/route-progress.test.ts
```

Expected: PASS。

- [ ] **Step 6: 提交**

```powershell
git add lib/learning/course-unlock.ts lib/learning/route-progress.ts tests/learning/course-unlock.test.ts tests/learning/route-progress.test.ts
git commit -m "feat: add n4 course unlock rules"
```

---

### Task 7: 升级课程仓储和今日新课选择

**Files:**
- Modify: `lib/db/repositories/curriculum-repository.ts`
- Modify: `tests/db/curriculum-repository.test.ts`
- Modify: `lib/learning/session-service.ts`
- Modify: `tests/learning/session-service.test.ts`
- Modify: `lib/app-data.ts`

- [ ] **Step 1: 写入失败的仓储映射测试**

```ts
expect(
  mapCurriculumTopicSummaryRow({
    id: "topic-n4-verb-forms",
    courseCode: "n4",
    courseTitle: "JLPT N4",
    code: "n4-verb-forms",
    title: "动词变化与动作连接",
    description: "从ます形过渡到常见动词变化。",
    orderIndex: "1",
    lessonCount: "3",
    itemCount: "12",
  }),
).toMatchObject({
  courseCode: "n4",
  courseTitle: "JLPT N4",
  orderIndex: 1,
});
```

为下一课选择增加一个仓储契约测试，断言查询参数包含 `userId`，并且 SQL 同时读取 `courses`、`topics`、`mastery_states`。

- [ ] **Step 2: 扩展仓储返回类型和 SQL**

`CurriculumTopicSummary` 增加：

```ts
courseCode: "n5" | "n4";
courseTitle: string;
courseOrderIndex: number;
```

课程列表与进度查询都连接 `courses c ON c.id = t.courseId`，使用：

```sql
WHERE c.code IN ('n5', 'n4')
  AND t.id <> 'topic-kana-foundation'
  AND t.active = 1
ORDER BY
  CASE c.code WHEN 'n5' THEN 1 WHEN 'n4' THEN 2 END,
  t.orderIndex ASC
```

主题详情也返回 `courseCode` 和 `courseTitle`。

- [ ] **Step 3: 让下一课只接收允许的新课主题**

修改签名：

```ts
export async function getNextCurriculumLesson(
  connection: PoolConnection,
  userId: string,
  allowedTopicIds: string[],
): Promise<{ lessonId: string; topicId: string; knowledgeItemIds: string[] } | undefined>
```

当 `allowedTopicIds` 为空时直接返回 `undefined`。SQL 使用参数化 `IN (?, ...)`，只查当前可进入主题，不从所有活跃课程中盲选。

- [ ] **Step 4: 在规划输入中计算允许主题**

`loadPlanningInput()` 读取主题进度后调用 `buildCourseUnlockState()`。允许的新课主题为：

1. N5 最早未完成主题；五十音未完成时为空。
2. N5 完成后，N4 状态为 `current` 或 `in_progress` 的最早主题。

到期复习和薄弱项查询保持不加课程锁过滤，确保已学内容始终能够复习。

- [ ] **Step 5: 写入并运行会话服务测试**

增加：

```ts
it("does not schedule locked N4 items as new lesson content", async () => {
  // planning dependency returns no allowed N4 lesson item IDs
  // due N4 item remains present in dueItemIds
  // assert due item becomes warmup while next lesson is N5 or absent
});
```

Run:

```powershell
npm test -- tests/db/curriculum-repository.test.ts tests/learning/session-service.test.ts tests/learning/session-planner.test.ts
```

Expected: PASS。

- [ ] **Step 6: 提交**

```powershell
git add lib/db/repositories/curriculum-repository.ts tests/db/curriculum-repository.test.ts lib/learning/session-service.ts tests/learning/session-service.test.ts lib/app-data.ts
git commit -m "feat: schedule unlocked n4 lessons"
```

---

### Task 8: 升级资料库和主题详情界面

**Files:**
- Modify: `app/library/page.tsx`
- Modify: `components/library/topic-overview.tsx`
- Modify: `components/library/topic-detail.tsx`
- Create: `tests/components/topic-overview.test.tsx`
- Create: `tests/components/topic-detail.test.tsx`

- [ ] **Step 1: 写入失败的组件测试**

资料库测试使用一个 N5 主题和两个 N4 主题：

```tsx
render(
  <TopicOverview
    kanaCount={71}
    courses={[
      { code: "n5", title: "JLPT N5", topics: [n5Topic] },
      {
        code: "n4",
        title: "JLPT N4",
        topics: [
          { ...n4Topic, unlockState: "current" },
          { ...lockedN4Topic, unlockState: "locked" },
        ],
      },
    ]}
  />,
);

expect(screen.getByRole("heading", { name: "JLPT N4" })).toBeTruthy();
expect(screen.getByRole("link", { name: /动词变化与动作连接/ })).toBeTruthy();
expect(screen.queryByRole("link", { name: /经历、想法与计划/ })).toBeNull();
expect(screen.getByText("完成前一主题后解锁")).toBeTruthy();
```

主题详情测试断言 N4 标题来自数据：

```tsx
expect(screen.getByText("JLPT N4 主题课程")).toBeTruthy();
expect(screen.queryByText("JLPT N5 主题课程")).toBeNull();
```

- [ ] **Step 2: 运行测试并确认失败**

Run:

```powershell
npm test -- tests/components/topic-overview.test.tsx tests/components/topic-detail.test.tsx
```

Expected: FAIL，当前组件未分组且主题详情写死 N5。

- [ ] **Step 3: 实现按课程分组的资料库**

定义视图模型：

```ts
export interface CurriculumCourseView {
  code: "n5" | "n4";
  title: string;
  description: string;
  topics: Array<CurriculumTopicSummary & {
    unlockState: "completed" | "current" | "in_progress" | "locked";
    lockReason?: string;
  }>;
}
```

`TopicOverview` 按课程渲染无嵌套卡片的分区。锁定主题使用 `LockKeyhole` 图标、状态文字和普通 `article`；可进入主题使用 `Link`。

- [ ] **Step 4: 让主题详情使用真实课程元数据**

替换写死文案：

```tsx
<p className="mt-5 text-sm font-semibold text-red-800">
  {topic.courseTitle} 主题课程
</p>
```

保留现有课节导航、解释、易混项和发音教练。

- [ ] **Step 5: 更新资料库页面文案**

标题改为：

```tsx
<h1>从 N5 基础走向 N4 日常表达。</h1>
<p>按真实场景学习词汇、语法、听力和口语；新主题按掌握证据逐步解锁。</p>
```

- [ ] **Step 6: 运行组件测试**

Run:

```powershell
npm test -- tests/components/topic-overview.test.tsx tests/components/topic-detail.test.tsx
```

Expected: PASS。

- [ ] **Step 7: 提交**

```powershell
git add app/library/page.tsx components/library/topic-overview.tsx components/library/topic-detail.tsx tests/components/topic-overview.test.tsx tests/components/topic-detail.test.tsx
git commit -m "feat: show n4 curriculum in library"
```

---

### Task 9: 将发音教练推广到 N4

**Files:**
- Modify: `lib/curriculum/pronunciation-coach.ts`
- Modify: `components/pronunciation/pronunciation-coach.tsx`
- Modify: `components/pronunciation/n5-audio-player.tsx`
- Modify: `tests/curriculum/pronunciation-coach.test.ts`
- Modify: `tests/components/pronunciation-coach.test.tsx`

- [ ] **Step 1: 写入失败的 N4 发音测试**

```ts
it("provides phrase and mora coaching for every N4 speaking item", () => {
  for (const knowledgeItemId of [
    "speaking-daily-sequence-n4",
    "speaking-past-negative-n4",
    "speaking-experience-answer-n4",
    "speaking-future-plan-n4",
    "speaking-ask-permission-n4",
    "speaking-explain-obligation-n4",
  ]) {
    const coach = getPronunciationCoach(knowledgeItemId);
    expect(coach).toBeDefined();
    expect(coach?.level).toBe("n4");
    expect(coach?.phrases.length).toBeGreaterThan(0);
    expect(coach?.phrases.every((phrase) => phrase.morae.length > 0)).toBe(true);
  }
});
```

组件测试断言：

```tsx
expect(screen.getByRole("region", { name: "日语发音教练" })).toBeTruthy();
```

- [ ] **Step 2: 扩展发音定义**

在 `PronunciationCoachDefinition` 增加：

```ts
level: "n5" | "n4";
```

将音频路径函数改为：

```ts
export function getPronunciationAudioPath(
  level: "n5" | "n4",
  audioKey: string,
): string {
  return `/audio/${level}/pronunciation/${encodeURIComponent(audioKey)}.mp3`;
}
```

现有三个 N5 教练补 `level: "n5"`；六个 N4 口语项补 `level: "n4"`。

- [ ] **Step 3: 增加 N4 语块和逐音内容**

至少包含以下完整句：

```ts
[
  "起きて、朝ごはんを食べます。",
  "昨日はテレビを見ませんでした。",
  "はい、一度行ったことがあります。",
  "来週、京都へ行くつもりです。",
  "ここに座ってもいいですか。",
  "九時までに帰らなければなりません。",
]
```

每句拆为 2 至 4 个语块；每个语块提供假名、罗马音、音频键、逐音数组和练习组。促音、长音、拨音和拗音作为一个节拍单位处理，不能把小假名单独当成一拍。

- [ ] **Step 4: 通用化组件名称和可访问文本**

`PronunciationCoach` 的 section 改为：

```tsx
<section className="grid gap-6" aria-label="日语发音教练">
```

保留 `components/pronunciation/n5-audio-player.tsx` 文件名以兼容当前未提交的 N5 逐音教读改动，但将导出的组件重命名为 `CourseAudioPlayer`，并让 props 接收完整 `src`。调用方使用 `getPronunciationAudioPath(coach.level, audioKey)` 生成路径。

- [ ] **Step 5: 运行发音测试**

Run:

```powershell
npm test -- tests/curriculum/pronunciation-coach.test.ts tests/components/pronunciation-coach.test.tsx
```

Expected: PASS。

- [ ] **Step 6: 提交**

```powershell
git add lib/curriculum/pronunciation-coach.ts components/pronunciation/pronunciation-coach.tsx components/pronunciation/n5-audio-player.tsx tests/curriculum/pronunciation-coach.test.ts tests/components/pronunciation-coach.test.tsx
git commit -m "feat: teach pronunciation in n4 lessons"
```

---

### Task 10: 完成 N4 路线显示

**Files:**
- Modify: `components/dashboard/route-map.tsx`
- Modify: `tests/learning/route-progress.test.ts`
- Create: `tests/components/route-map.test.tsx`
- Modify: `lib/app-data.ts`

- [ ] **Step 1: 写入失败的路线组件测试**

```tsx
render(
  <RouteMap
    stages={[
      {
        code: "n4-verb-forms",
        title: "动词变化与动作连接",
        description: "动词变化基础",
        orderIndex: 5,
        state: "current",
        completedCount: 2,
        totalCount: 12,
        progressPercent: 17,
        href: "/library/n4-verb-forms",
      },
      {
        code: "n4-experiences-plans",
        title: "经历、想法与计划",
        description: "完成前一主题后解锁",
        orderIndex: 6,
        state: "locked",
      },
    ]}
  />,
);

expect(screen.getByRole("link", { name: /动词变化与动作连接/ })).toBeTruthy();
expect(screen.getByText("完成前一主题后解锁")).toBeTruthy();
```

- [ ] **Step 2: 让路线模型返回 N4 主题节点**

`getDashboardRouteEvidence()` 返回 N5 与 N4 主题。`buildEvidenceBackedRoute()` 不再创建假的单个 N4 节点，而是使用三个真实 N4 主题进度。

锁定描述规则：

```ts
const lockReason =
  !n4Unlocked
    ? "完成三个 N5 主题后解锁"
    : "完成前一主题后解锁";
```

- [ ] **Step 3: 调整路线布局**

保持现有状态样式和图标，将网格改为可容纳更多节点的响应式布局：

```tsx
<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
```

节点保持固定最小高度，长标题允许换行，不缩放字体。

- [ ] **Step 4: 运行路线测试**

Run:

```powershell
npm test -- tests/learning/route-progress.test.ts tests/components/route-map.test.tsx
```

Expected: PASS。

- [ ] **Step 5: 提交**

```powershell
git add components/dashboard/route-map.tsx tests/components/route-map.test.tsx tests/learning/route-progress.test.ts lib/app-data.ts
git commit -m "feat: show evidence backed n4 route"
```

---

### Task 11: 数据库、全量测试、构建与浏览器验收

**Files:**
- Modify only if verification reveals a defect in files touched by Tasks 1-10.

- [ ] **Step 1: 检查工作区，不覆盖既有 N5 改动**

Run:

```powershell
git status --short
git diff -- components/pronunciation/phrase-coach.tsx lib/curriculum/pronunciation-coach.ts tests/components/pronunciation-coach.test.tsx tests/curriculum/pronunciation-coach.test.ts
```

Expected: 明确区分开始本计划前已经存在的 N5 逐音教读改动；任何冲突都以保留现有功能为前提合并。

- [ ] **Step 2: 执行迁移和 N4 种子验证**

Run:

```powershell
npm run db:migrate
npm run db:verify:n4-curriculum
```

Expected: 两条命令退出码为 0；输出包含 1 个 N4 课程、3 个主题、9 个课节且无无效题目。

- [ ] **Step 3: 运行完整测试**

Run:

```powershell
npm test
```

Expected: 全部测试 PASS，无跳过的 N4 核心测试。

- [ ] **Step 4: 运行生产构建**

Run:

```powershell
npm run build
```

Expected: Next.js production build 成功，无 TypeScript、ESLint 或路由生成错误。

- [ ] **Step 5: 启动或复用开发服务器**

先检查端口：

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
```

若没有服务，后台启动：

```powershell
Start-Process -FilePath "E:\env\nodejs\npm.cmd" -ArgumentList "run","dev" -WorkingDirectory "E:\devlop\nihongo-path" -WindowStyle Hidden
```

Expected: `http://localhost:3000/` 返回 HTTP 200。

- [ ] **Step 6: 使用浏览器完成桌面验收**

检查：

1. `/library` 同时显示 N5 和 N4 分区。
2. 未满足 N5 条件时，N4 显示锁定原因且没有可进入链接。
3. 使用测试数据满足解锁条件后，`n4-verb-forms` 可进入。
4. `/library/n4-verb-forms` 显示“JLPT N4 主题课程”。
5. N4 口语项可播放标准音、慢速音、语块和逐音教读。
6. `/today` 的到期复习仍优先于 N4 新课。
7. 首页路线显示三个真实 N4 主题，不显示假的单个 N4 节点。

- [ ] **Step 7: 使用浏览器完成移动端验收**

在 390x844 视口检查 `/`、`/library`、`/library/n4-verb-forms` 和 `/today`：

1. 标题、状态、按钮不溢出。
2. 路线纵向阅读顺序正确。
3. 发音按钮和逐音按钮至少 44px 可点击高度。
4. 锁定说明与主题标题不重叠。

- [ ] **Step 8: 提交验收修复**

若有修复：

```powershell
git add app components lib tests scripts package.json
git commit -m "fix: complete n4 learning loop acceptance"
```

若无修复，不创建空提交。

- [ ] **Step 9: 最终状态检查**

Run:

```powershell
git status --short
git log -12 --oneline
```

Expected: N4 计划涉及的文件均已提交；计划开始前未提交的 N5 逐音教读文件保持原有状态或已在明确兼容的提交中合并，未被删除或回退。
