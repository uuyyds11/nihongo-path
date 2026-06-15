# 智能定级与自由学习路线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为现有 Next.js 与 MySQL 日语学习系统增加可恢复的自适应定级、自由选级、主题级待确认状态，并让今日学习从用户当前路线选择新课。

**Architecture:** 新增纯领域模块负责测评分支、推荐等级和路线确认，新增独立仓储与事务服务负责持久化；现有课程、FSRS、掌握度和会话服务继续作为唯一学习证据来源。今日规划器只增加“待确认抽查项”输入，课程访问由硬锁改为可浏览、当前和真实完成三类状态。

**Tech Stack:** Next.js 15 App Router、React 19、TypeScript、MySQL 8、mysql2、Vitest、Testing Library、Playwright、Tailwind CSS 4

---

## 文件结构

### 新增领域与服务

- `lib/placement/types.ts`：测评、推荐和路线偏好的领域类型。
- `lib/placement/question-selector.ts`：按能力分支和表现选择下一题。
- `lib/placement/recommendation.ts`：计算分支摘要、推荐等级与主题。
- `lib/placement/route-preferences.ts`：计算手动跳级的待确认主题和新课范围。
- `lib/placement/service.ts`：创建、恢复、答题和完成测评的事务编排。
- `lib/db/repositories/placement-repository.ts`：四张新表的参数化 SQL 与行映射。

### 新增数据库与接口

- `lib/db/migrations/20260615-placement-and-flexible-path.ts`：创建测评、答案、偏好和路线确认表。
- `app/api/placement/route.ts`：创建或恢复测评。
- `app/api/placement/answer/route.ts`：幂等提交测评答案。
- `app/api/placement/complete/route.ts`：完成测评并保存推荐路线。
- `app/api/learning-path/route.ts`：读取和保存手动路线。

### 新增页面与组件

- `app/placement/page.tsx`：测评页面。
- `app/placement/result/page.tsx`：测评结果。
- `app/settings/learning-path/page.tsx`：学习路线设置。
- `components/placement/starting-point.tsx`：首次起点选择。
- `components/placement/placement-flow.tsx`：一题一屏测评交互。
- `components/placement/placement-result.tsx`：推荐结果和能力摘要。
- `components/learning-path/learning-path-settings.tsx`：自由选级与重新测评。
- `components/dashboard/learning-path-banner.tsx`：首页当前路线与待确认提示。

### 修改现有边界

- `lib/learning/core-types.ts`：增加 `confirmation` 会话段。
- `lib/learning/session-planner.ts`：在复习、薄弱项之后插入有上限的待确认抽查。
- `lib/learning/session-service.ts`：读取路线偏好、待确认样本和当前主题。
- `lib/learning/course-unlock.ts`：从硬性等级链改为可访问、当前和完成状态。
- `lib/learning/route-progress.ts`：输出当前等级和待确认信息。
- `lib/db/repositories/curriculum-repository.ts`：按指定等级与主题查询新课和抽查样本。
- `lib/app-data.ts`：组合路线偏好、资料库和首页数据。
- `app/page.tsx`、`app/today/page.tsx`、`app/library/page.tsx`：未建立偏好时引导起点选择。
- `components/dashboard/route-map.tsx`、`components/library/topic-overview.tsx`：移除不可访问硬锁，展示路线状态。
- `components/app-shell.tsx`：增加学习路线设置入口。

## Task 1：建立测评与路线领域类型

**Files:**
- Create: `lib/placement/types.ts`
- Test: `tests/placement/types.test.ts`

- [ ] **Step 1: 写入类型守卫失败测试**

```ts
import { describe, expect, it } from "vitest";
import {
  isLearningLevel,
  isPlacementSkill,
  type LearningLevel,
} from "@/lib/placement/types";

describe("placement types", () => {
  it("accepts supported learning levels only", () => {
    const valid: LearningLevel[] = ["kana", "n5", "n4", "n3", "n2", "n1"];
    expect(valid.every(isLearningLevel)).toBe(true);
    expect(isLearningLevel("n0")).toBe(false);
  });

  it("accepts the five placement skills only", () => {
    expect(["kana", "vocabulary", "kanji", "grammar", "reading"].every(isPlacementSkill)).toBe(true);
    expect(isPlacementSkill("speaking")).toBe(false);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `npm test -- tests/placement/types.test.ts`

Expected: FAIL，提示无法解析 `@/lib/placement/types`。

- [ ] **Step 3: 创建完整领域类型和守卫**

```ts
import type { CurriculumCourseCode } from "@/lib/curriculum/types";

export type LearningLevel = "kana" | CurriculumCourseCode;
export type PlacementSkill = "kana" | "vocabulary" | "kanji" | "grammar" | "reading";
export type PlacementAttemptStatus = "active" | "completed" | "abandoned";
export type LearningStartMode = "placement" | "zero" | "manual";
export type RouteConfirmationStatus = "pending_confirmation" | "confirmed";
export type RouteConfirmationSource = "placement" | "manual_skip" | "practice";

export interface PlacementAttemptRecord {
  id: string;
  userId: string;
  status: PlacementAttemptStatus;
  recommendedLevel: LearningLevel | null;
  recommendedTopicId: string | null;
  result: PlacementResult | null;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
}

export interface PlacementAnswerRecord {
  id: string;
  attemptId: string;
  userId: string;
  questionTemplateId: string;
  knowledgeItemId: string;
  level: LearningLevel;
  skill: PlacementSkill;
  difficulty: number;
  isCorrect: boolean;
  uncertain: boolean;
  responseTimeMs: number;
  answer: Record<string, unknown>;
  occurredAt: string;
  idempotencyKey: string;
}

export interface PlacementQuestion {
  questionTemplateId: string;
  knowledgeItemId: string;
  level: LearningLevel;
  skill: PlacementSkill;
  difficulty: number;
  prompt: Record<string, unknown>;
  answer: Record<string, unknown>;
}

export interface PlacementSkillResult {
  skill: PlacementSkill;
  highestStableLevel: LearningLevel;
  answeredCount: number;
  correctCount: number;
  stoppedAfterFailures: boolean;
}

export interface PlacementResult {
  recommendedLevel: LearningLevel;
  recommendedTopicId: string | null;
  confidence: "low" | "medium" | "high";
  skills: PlacementSkillResult[];
  pendingCourseCodes: CurriculumCourseCode[];
}

export interface UserLearningPreference {
  userId: string;
  startMode: LearningStartMode;
  currentLevel: LearningLevel;
  currentTopicId: string | null;
  placementAttemptId: string | null;
  updatedAt: string;
}

export interface RouteConfirmationRecord {
  userId: string;
  scopeType: "topic";
  scopeId: string;
  status: RouteConfirmationStatus;
  source: RouteConfirmationSource;
  sampledItemCount: number;
  failedItemCount: number;
  updatedAt: string;
}

const learningLevels = new Set<LearningLevel>(["kana", "n5", "n4", "n3", "n2", "n1"]);
const placementSkills = new Set<PlacementSkill>(["kana", "vocabulary", "kanji", "grammar", "reading"]);

export function isLearningLevel(value: unknown): value is LearningLevel {
  return typeof value === "string" && learningLevels.has(value as LearningLevel);
}

export function isPlacementSkill(value: unknown): value is PlacementSkill {
  return typeof value === "string" && placementSkills.has(value as PlacementSkill);
}
```

- [ ] **Step 4: 运行类型测试**

Run: `npm test -- tests/placement/types.test.ts`

Expected: PASS，2 tests passed。

- [ ] **Step 5: 提交领域类型**

```powershell
git add lib/placement/types.ts tests/placement/types.test.ts
git commit -m "feat: add placement domain types"
```

## Task 2：实现自适应选题和推荐规则

**Files:**
- Create: `lib/placement/question-selector.ts`
- Create: `lib/placement/recommendation.ts`
- Test: `tests/placement/question-selector.test.ts`
- Test: `tests/placement/recommendation.test.ts`

- [ ] **Step 1: 写入分支停止和升阶测试**

```ts
import { describe, expect, it } from "vitest";
import { selectNextPlacementQuestion } from "@/lib/placement/question-selector";
import type { PlacementAnswerRecord, PlacementQuestion } from "@/lib/placement/types";

const questions: PlacementQuestion[] = [
  { questionTemplateId: "n5-g-1", knowledgeItemId: "g1", level: "n5", skill: "grammar", difficulty: 1, prompt: {}, answer: {} },
  { questionTemplateId: "n4-g-1", knowledgeItemId: "g2", level: "n4", skill: "grammar", difficulty: 2, prompt: {}, answer: {} },
  { questionTemplateId: "n3-g-1", knowledgeItemId: "g3", level: "n3", skill: "grammar", difficulty: 3, prompt: {}, answer: {} },
];

function answer(id: string, correct: boolean): PlacementAnswerRecord {
  return {
    id, attemptId: "a1", userId: "u1", questionTemplateId: id,
    knowledgeItemId: id, level: id.slice(0, 2) as "n5" | "n4" | "n3",
    skill: "grammar", difficulty: 1, isCorrect: correct, uncertain: false,
    responseTimeMs: 900, answer: {}, occurredAt: "2026-06-15T10:00:00.000Z",
    idempotencyKey: id,
  };
}

describe("selectNextPlacementQuestion", () => {
  it("moves upward after a correct answer", () => {
    expect(selectNextPlacementQuestion(questions, [answer("n5-g-1", true)])?.level).toBe("n4");
  });

  it("stops a skill after two consecutive failures", () => {
    expect(selectNextPlacementQuestion(questions, [
      answer("n5-g-1", false),
      answer("n4-g-1", false),
    ])).toBeNull();
  });
});
```

- [ ] **Step 2: 写入保守推荐测试**

```ts
import { describe, expect, it } from "vitest";
import { recommendPlacement } from "@/lib/placement/recommendation";

describe("recommendPlacement", () => {
  it("does not recommend n2 without stable grammar and reading evidence", () => {
    const result = recommendPlacement({
      skillLevels: {
        kana: "n1",
        vocabulary: "n2",
        kanji: "n2",
        grammar: "n3",
        reading: "n3",
      },
      answeredCount: 18,
      topicIdsByLevel: { n5: "t5", n4: "t4", n3: "t3", n2: "t2", n1: "t1" },
    });
    expect(result.recommendedLevel).toBe("n3");
    expect(result.recommendedTopicId).toBe("t3");
  });
});
```

- [ ] **Step 3: 运行两个测试并确认失败**

Run: `npm test -- tests/placement/question-selector.test.ts tests/placement/recommendation.test.ts`

Expected: FAIL，两个模块尚不存在。

- [ ] **Step 4: 实现选题规则**

`selectNextPlacementQuestion()` 必须：

```ts
export function selectNextPlacementQuestion(
  questions: PlacementQuestion[],
  answers: PlacementAnswerRecord[],
): PlacementQuestion | null {
  const answeredIds = new Set(answers.map((item) => item.questionTemplateId));
  const skillAnswers = answers.filter((item) => item.skill === questions[0]?.skill);
  const lastTwo = skillAnswers.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((item) => !item.isCorrect || item.uncertain)) {
    return null;
  }
  return [...questions]
    .filter((question) => !answeredIds.has(question.questionTemplateId))
    .sort((left, right) => left.difficulty - right.difficulty)[0] ?? null;
}
```

生产实现同时导出 `selectNextAcrossSkills()`，按 `kana -> vocabulary -> kanji -> grammar -> reading` 轮转，限制总题数为 25，并确保每个未停止分支至少获得 3 道题机会。

- [ ] **Step 5: 实现推荐规则**

`recommendPlacement()` 使用等级序号 `kana=0, n5=1, n4=2, n3=3, n2=4, n1=5`。整体等级取词汇、汉字、语法、阅读的保守下界；N2 和 N1 必须同时满足语法、阅读。少于 15 题时置信度为 `low`，15 至 20 题为 `medium`，21 题以上为 `high`。

- [ ] **Step 6: 运行领域测试**

Run: `npm test -- tests/placement/question-selector.test.ts tests/placement/recommendation.test.ts`

Expected: PASS。

- [ ] **Step 7: 提交规则**

```powershell
git add lib/placement/question-selector.ts lib/placement/recommendation.ts tests/placement
git commit -m "feat: add adaptive placement rules"
```

## Task 3：增加 MySQL 表和仓储

**Files:**
- Create: `lib/db/migrations/20260615-placement-and-flexible-path.ts`
- Modify: `lib/db/migrations/index.ts`
- Create: `lib/db/repositories/placement-repository.ts`
- Test: `tests/db/placement-migration-shape.test.ts`
- Test: `tests/db/placement-repository.test.ts`

- [ ] **Step 1: 写入迁移结构测试**

```ts
import { describe, expect, it } from "vitest";
import { placementMigration } from "@/lib/db/migrations/20260615-placement-and-flexible-path";

describe("placement migration", () => {
  it("creates placement and route tables with idempotency constraints", () => {
    const sql = placementMigration.statements.join("\n");
    expect(placementMigration.id).toBe("20260615_placement_and_flexible_path");
    for (const table of [
      "placement_attempts",
      "placement_answers",
      "user_learning_preferences",
      "route_confirmations",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
    expect(sql).toContain("idempotencyKey VARCHAR(191) NOT NULL UNIQUE");
    expect(sql).toContain("UNIQUE KEY placement_active_user_status_idx");
  });
});
```

- [ ] **Step 2: 运行迁移测试并确认失败**

Run: `npm test -- tests/db/placement-migration-shape.test.ts`

Expected: FAIL，迁移模块不存在。

- [ ] **Step 3: 创建迁移**

四张表字段严格对应设计文档。`placement_attempts.resultJson` 可空；所有时间使用 `DATETIME(3)`；`route_confirmations` 主键为 `(userId, scopeType, scopeId)`；`user_learning_preferences.userId` 为主键。

MySQL 不能用部分唯一索引限制活动状态，因此 `placement_attempts` 增加可空生成列：

```sql
activeUserId VARCHAR(191)
  GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN userId ELSE NULL END) STORED,
UNIQUE KEY placement_active_user_status_idx (activeUserId)
```

- [ ] **Step 4: 注册迁移并验证顺序**

将 `placementMigration` 放在 `n3N1CurriculumMigration` 之后，保持已有迁移 ID 不变。

- [ ] **Step 5: 写入仓储映射和参数化 SQL 测试**

覆盖：

- 活动测评读取。
- 测评答案按发生时间读取。
- 幂等键读取。
- 测评与答案写入。
- 偏好 upsert。
- 路线确认批量 upsert。
- 当前偏好与待确认主题读取。

每个测试使用假的 `PoolConnection.execute` 捕获 SQL 和参数，并断言用户输入只出现在参数数组。

- [ ] **Step 6: 实现仓储**

导出：

```ts
getActivePlacementAttempt(connection, userId)
getPlacementAttempt(connection, attemptId, userId)
insertPlacementAttempt(connection, record)
updatePlacementAttempt(connection, record)
listPlacementAnswers(connection, attemptId)
getPlacementAnswerByIdempotencyKey(connection, idempotencyKey)
insertPlacementAnswer(connection, record)
getLearningPreference(connection, userId)
upsertLearningPreference(connection, preference)
listRouteConfirmations(connection, userId)
upsertRouteConfirmations(connection, confirmations)
```

- [ ] **Step 7: 运行数据库单元测试**

Run: `npm test -- tests/db/placement-migration-shape.test.ts tests/db/placement-repository.test.ts tests/db/migration-runner.test.ts`

Expected: PASS。

- [ ] **Step 8: 提交数据库基础**

```powershell
git add lib/db/migrations lib/db/repositories/placement-repository.ts tests/db
git commit -m "feat: persist placement and learning path"
```

## Task 4：建立测评题库查询和事务服务

**Files:**
- Modify: `lib/db/repositories/content-repository.ts`
- Create: `lib/placement/service.ts`
- Test: `tests/placement/service.test.ts`

- [ ] **Step 1: 写入服务行为测试**

测试夹具必须验证：

1. 已有活动测评直接恢复。
2. 没有活动测评时创建新记录并返回第一题。
3. 重复幂等键返回已有答案，不推进两次。
4. 正常答题持久化后返回下一题。
5. 题目耗尽时返回 `completed: true`。
6. 完成测评时在同一事务更新 attempt、偏好和路线确认。

- [ ] **Step 2: 运行服务测试并确认失败**

Run: `npm test -- tests/placement/service.test.ts`

Expected: FAIL，服务模块不存在。

- [ ] **Step 3: 增加测评题库查询**

新增 `listPlacementQuestions(connection)`，只选择：

- 活跃知识项和题目。
- `multiple_choice`、`grammar_gap`、`kanji_reading`、`typed_recall`。
- 能从课程代码、`primarySkill` 和难度得到测评元数据的题目。

阅读题通过 `contentJson.contentType = "reading"` 映射为 `reading` 分支；五十音不进入该 SQL，由现有 `kanaCoreSeed` 提供基础题。

- [ ] **Step 4: 实现可注入依赖的测评服务**

公开生产函数：

```ts
getOrCreatePlacement({ userId })
submitPlacementAnswer({
  userId,
  attemptId,
  questionTemplateId,
  submittedAnswer,
  uncertain,
  responseTimeMs,
  idempotencyKey,
})
completePlacement({ userId, attemptId })
saveManualLearningPath({ userId, level })
getLearningPath({ userId })
```

另导出 `createPlacementServiceForTests(dependencies)`。答案判断复用 `evaluateAnswer()`，不复制字符串比较规则。

- [ ] **Step 5: 保证测评不伪造掌握度**

测评答案只写 `placement_answers`。本任务不得调用 `processAnswerInTransaction()`，不得写 `memory_states` 或 `mastery_states`。完成测评只写推荐偏好和主题级确认。

- [ ] **Step 6: 运行服务和答案判断测试**

Run: `npm test -- tests/placement/service.test.ts tests/learning/answer-evaluation.test.ts`

Expected: PASS。

- [ ] **Step 7: 提交测评服务**

```powershell
git add lib/db/repositories/content-repository.ts lib/placement/service.ts tests/placement/service.test.ts
git commit -m "feat: add placement assessment service"
```

## Task 5：增加测评与路线 API

**Files:**
- Create: `app/api/placement/route.ts`
- Create: `app/api/placement/answer/route.ts`
- Create: `app/api/placement/complete/route.ts`
- Create: `app/api/learning-path/route.ts`
- Test: `tests/api/placement-routes.test.ts`

- [ ] **Step 1: 写入 API 合同测试**

覆盖：

- `GET /api/placement` 创建或恢复。
- 答题接口缺少 `Idempotency-Key` 返回 400。
- 非法 `attemptId`、`questionTemplateId`、`uncertain` 返回 400。
- 完成接口返回结果与偏好。
- 路线接口拒绝 `n0`，接受 `kana` 至 `n1`。
- 服务异常以中文可操作错误返回，状态码区分 400 与 500。

- [ ] **Step 2: 运行 API 测试并确认失败**

Run: `npm test -- tests/api/placement-routes.test.ts`

Expected: FAIL，路由不存在。

- [ ] **Step 3: 实现四组路由**

所有路由使用 `local-user`，输入在调用服务前收窄。答题接口必须读取：

```ts
const idempotencyKey = request.headers.get("Idempotency-Key");
```

路线 `GET` 返回 `{ preference, confirmations }`；`POST` 接收 `{ level }`。

- [ ] **Step 4: 运行 API 测试**

Run: `npm test -- tests/api/placement-routes.test.ts tests/api/session-routes.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交 API**

```powershell
git add app/api/placement app/api/learning-path tests/api/placement-routes.test.ts
git commit -m "feat: expose placement and learning path APIs"
```

## Task 6：把自由路线接入课程和今日规划

**Files:**
- Modify: `lib/learning/core-types.ts`
- Modify: `lib/learning/session-planner.ts`
- Modify: `lib/learning/session-service.ts`
- Modify: `lib/learning/course-unlock.ts`
- Modify: `lib/learning/route-progress.ts`
- Modify: `lib/db/repositories/curriculum-repository.ts`
- Create: `lib/placement/route-preferences.ts`
- Test: `tests/placement/route-preferences.test.ts`
- Modify: `tests/learning/session-planner.test.ts`
- Modify: `tests/learning/session-service.test.ts`
- Modify: `tests/learning/course-unlock.test.ts`
- Modify: `tests/learning/route-progress.test.ts`

- [ ] **Step 1: 写入手动跳级确认范围测试**

```ts
import { describe, expect, it } from "vitest";
import { buildManualRouteSelection } from "@/lib/placement/route-preferences";

describe("manual route selection", () => {
  it("marks lower course topics for confirmation without completing them", () => {
    const result = buildManualRouteSelection({
      userId: "u1",
      level: "n3",
      topics: [
        { id: "n5-a", courseCode: "n5", orderIndex: 1 },
        { id: "n4-a", courseCode: "n4", orderIndex: 1 },
        { id: "n3-a", courseCode: "n3", orderIndex: 1 },
      ],
      now: "2026-06-15T10:00:00.000Z",
    });
    expect(result.preference.currentTopicId).toBe("n3-a");
    expect(result.confirmations.map((item) => item.scopeId)).toEqual(["n5-a", "n4-a"]);
    expect(result.confirmations.every((item) => item.status === "pending_confirmation")).toBe(true);
  });
});
```

- [ ] **Step 2: 写入规划器抽查上限测试**

在 `tests/learning/session-planner.test.ts` 增加：

```ts
it.each([[10, 1], [15, 2], [20, 3]] as const)(
  "limits confirmation tasks for %i minutes",
  (targetMinutes, expectedMaximum) => {
    const tasks = planDailySession({
      ...baseInput(targetMinutes),
      confirmationItemIds: ["kana-a", "kana-i", "kana-u", "kana-e"],
    });
    expect(tasks.filter((task) => task.segment === "confirmation").length)
      .toBeLessThanOrEqual(expectedMaximum);
  },
);
```

- [ ] **Step 3: 运行相关测试并确认失败**

Run: `npm test -- tests/placement/route-preferences.test.ts tests/learning/session-planner.test.ts tests/learning/course-unlock.test.ts`

Expected: FAIL，缺少路线模块和 `confirmation` 段。

- [ ] **Step 4: 实现自由访问课程状态**

`buildCourseUnlockState()` 保留函数名减少调用方改动，但返回：

```ts
{
  courseAvailable: { n5: true, n4: true, n3: true, n2: true, n1: true },
  courseComplete,
  topicStates,
}
```

主题状态根据真实证据为 `completed`、`in_progress` 或 `available`；当前偏好指向的主题由路线组合层标记为 `current`。删除基于前一等级完成度的访问阻塞。

- [ ] **Step 5: 实现待确认抽查**

将 `SessionTaskSegment` 增加 `"confirmation"`。`PlanDailySessionInput` 增加 `confirmationItemIds`。规划顺序固定为：

```ts
due -> weak -> confirmation -> lesson -> reinforcement -> summary
```

如果 due 与 weak 已经占满问题预算，不产生 confirmation。抽查上限分别为 1、2、3。
`phaseForSegment("confirmation")` 映射为 `free_practice`，使抽查答案进入现有 FSRS 和掌握度流程，但不会被当作正式课程完成证据加权。

- [ ] **Step 6: 查询当前路线的新课和抽查样本**

在课程仓储新增：

```ts
getFirstTopicIdForCourse(connection, courseCode)
listTopicIdsBeforeCourse(connection, courseCode)
listConfirmationSampleItemIds(connection, userId, topicIds, limit)
```

抽查查询排除已经到期、已经处于 `learning`/`familiar` 的知识项，按主题顺序和难度稳定排序。

- [ ] **Step 7: 接入 session service**

`loadPlanningInput()` 读取偏好：

- 没有偏好时返回 `onboardingRequired: true`，不创建新会话。
- 有偏好时从 `currentTopicId` 或当前等级第一个主题选新课。
- 读取最多 3 个待确认样本。
- 已有当天会话仍原样返回，不重新规划。

公开的 `getOrCreateTodaySession()` 返回联合结果：

```ts
{ onboardingRequired: true }
| { onboardingRequired: false; session; tasks; goal }
```

- [ ] **Step 8: 运行路线和会话测试**

Run: `npm test -- tests/placement/route-preferences.test.ts tests/learning/session-planner.test.ts tests/learning/session-service.test.ts tests/learning/course-unlock.test.ts tests/learning/route-progress.test.ts`

Expected: PASS。

- [ ] **Step 9: 提交学习主链路**

```powershell
git add lib/placement/route-preferences.ts lib/learning lib/db/repositories/curriculum-repository.ts tests/placement tests/learning
git commit -m "feat: schedule flexible learning paths"
```

## Task 7：实现首次起点、测评和结果页面

**Files:**
- Create: `components/placement/starting-point.tsx`
- Create: `components/placement/placement-flow.tsx`
- Create: `components/placement/placement-result.tsx`
- Create: `app/placement/page.tsx`
- Create: `app/placement/result/page.tsx`
- Modify: `components/learning/today-flow.tsx`
- Test: `tests/components/starting-point.test.tsx`
- Test: `tests/components/placement-flow.test.tsx`
- Test: `tests/components/placement-result.test.tsx`

- [ ] **Step 1: 写入组件测试**

验证：

- 起点选择主操作为“开始水平测评”。
- “从零开始”调用路线接口保存 `kana`。
- 直接选择 N3 显示“基础内容将进入少量抽查”。
- 测评页面显示分支、进度、“不确定”和答案控件。
- 刷新后消费恢复接口返回的当前题。
- 结果页显示推荐等级、推荐主题、五项能力和待确认范围。

- [ ] **Step 2: 运行组件测试并确认失败**

Run: `npm test -- tests/components/starting-point.test.tsx tests/components/placement-flow.test.tsx tests/components/placement-result.test.tsx`

Expected: FAIL，组件不存在。

- [ ] **Step 3: 实现起点选择**

使用三个操作区：

- 红色主按钮：开始水平测评。
- 边框按钮：从零开始。
- 原生 `select` 加“使用这个等级”按钮：N5 至 N1。

保存成功后使用 `window.location.assign("/today")`，确保服务端页面重新读取偏好。

- [ ] **Step 4: 实现测评流程**

组件状态仅保存当前题、进度、提交状态和错误。服务端记录是恢复来源。每次答题发送随机幂等键；请求失败时保留已选答案并显示“重新提交”。

- [ ] **Step 5: 实现结果页**

能力摘要使用文本和数值，不只用颜色。提供：

- “按推荐开始”。
- “从更早等级开始”，默认选中推荐等级的前一级。
- “重新测评”。

- [ ] **Step 6: 接入今日学习 onboarding**

`TodayFlow` 收到 `{ onboardingRequired: true }` 时展示 `StartingPoint`，不把它当成加载错误。

- [ ] **Step 7: 运行组件和今日学习测试**

Run: `npm test -- tests/components/starting-point.test.tsx tests/components/placement-flow.test.tsx tests/components/placement-result.test.tsx tests/api/session-routes.test.ts`

Expected: PASS。

- [ ] **Step 8: 提交测评界面**

```powershell
git add app/placement components/placement components/learning/today-flow.tsx tests/components
git commit -m "feat: add placement assessment experience"
```

## Task 8：实现学习路线设置并升级首页和资料库

**Files:**
- Create: `components/learning-path/learning-path-settings.tsx`
- Create: `app/settings/learning-path/page.tsx`
- Create: `components/dashboard/learning-path-banner.tsx`
- Modify: `components/app-shell.tsx`
- Modify: `app/page.tsx`
- Modify: `app/library/page.tsx`
- Modify: `components/dashboard/route-map.tsx`
- Modify: `components/library/topic-overview.tsx`
- Modify: `lib/app-data.ts`
- Test: `tests/components/learning-path-settings.test.tsx`
- Modify: `tests/components/topic-overview.test.tsx`
- Create: `tests/components/learning-path-banner.test.tsx`

- [ ] **Step 1: 写入路线界面测试**

验证：

- 设置页显示当前起始方式、等级和主题。
- 切换等级说明只影响新课，不删除复习。
- 首页显示“当前学习 N3”和待确认主题数量。
- 资料库所有等级可进入。
- 当前主题显示“当前学习”，真实完成主题显示“已完成”。
- 不再显示“完成前一级后解锁”。

- [ ] **Step 2: 运行组件测试并确认失败**

Run: `npm test -- tests/components/learning-path-settings.test.tsx tests/components/learning-path-banner.test.tsx tests/components/topic-overview.test.tsx`

Expected: FAIL。

- [ ] **Step 3: 扩展 app data**

`getDashboardData()` 和 `getCurriculumLibraryData()` 同时读取：

- 学习偏好。
- 路线确认。
- 真实主题进度。

组合层决定 `current`，领域层仍只计算真实完成证据。

- [ ] **Step 4: 实现设置页和导航**

导航增加 `Settings` 图标和“学习路线”。设置页保存后展示成功状态，并说明当天活动会话不改变。

- [ ] **Step 5: 升级首页和资料库**

首页在 `TodayCard` 与统计之间加入窄幅路线信息栏。资料库用 `ArrowRight` 保持所有主题可浏览，状态文字改为“推荐”“当前学习”“可选择”“学习中”“已完成”。

- [ ] **Step 6: 运行组件测试**

Run: `npm test -- tests/components/learning-path-settings.test.tsx tests/components/learning-path-banner.test.tsx tests/components/topic-overview.test.tsx tests/components/route-map.test.tsx`

Expected: PASS。

- [ ] **Step 7: 提交路线界面**

```powershell
git add app/page.tsx app/library app/settings components lib/app-data.ts tests/components
git commit -m "feat: expose flexible learning path controls"
```

## Task 9：完善确认结果更新和回退逻辑

**Files:**
- Modify: `lib/learning/session-service.ts`
- Modify: `lib/db/repositories/placement-repository.ts`
- Modify: `lib/placement/route-preferences.ts`
- Test: `tests/placement/confirmation-progress.test.ts`
- Modify: `tests/learning/session-service.test.ts`

- [ ] **Step 1: 写入抽查结果测试**

覆盖：

- confirmation 答对后 `sampledItemCount + 1`。
- confirmation 答错后同时增加 `sampledItemCount` 和 `failedItemCount`。
- 同一主题抽查达到 5 项且无错误时标记 `confirmed`。
- 5 项中至少 2 项错误时保持待确认，并返回补基础建议。
- 普通 lesson/review 答案不改变主题抽查计数。

- [ ] **Step 2: 运行测试并确认失败**

Run: `npm test -- tests/placement/confirmation-progress.test.ts tests/learning/session-service.test.ts`

Expected: FAIL，确认结果尚未更新。

- [ ] **Step 3: 实现确认进度更新**

在 session answer 事务中，`task.segment === "confirmation"` 时根据知识项所属主题更新 `route_confirmations`。掌握度和 FSRS 仍通过现有答案事务正常更新。

导出纯函数：

```ts
applyConfirmationResult(record, isCorrect): RouteConfirmationRecord
```

规则固定为 5 个样本且 0 错误时 confirmed；错误达到 2 次时生成补基础建议，不强制切换 `currentLevel`。

- [ ] **Step 4: 运行确认和回归测试**

Run: `npm test -- tests/placement/confirmation-progress.test.ts tests/learning/session-service.test.ts tests/learning/answer-service.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交确认闭环**

```powershell
git add lib/placement lib/learning/session-service.ts lib/db/repositories/placement-repository.ts tests/placement tests/learning/session-service.test.ts
git commit -m "feat: track foundation confirmation results"
```

## Task 10：数据库、构建和浏览器验收

**Files:**
- Create: `scripts/verify-placement.ts`
- Modify: `package.json`
- Modify: `e2e/nihongo-path.spec.ts`
- Test: `tests/db/placement-migration-shape.test.ts`

- [ ] **Step 1: 增加数据库验证脚本**

验证：

- 四张表存在。
- `placement_answers.idempotencyKey` 唯一。
- `user_learning_preferences` 可写入并读取 `kana` 至 `n1`。
- 同一用户不能存在两个活动测评。
- 验证数据在事务结束前回滚，不污染本地用户。

在 `package.json` 增加：

```json
"db:verify:placement": "\"E:\\env\\nodejs\\node.exe\" node_modules/tsx/dist/cli.mjs scripts/verify-placement.ts"
```

- [ ] **Step 2: 增加 Playwright 流程**

新增测试：

1. 新用户在今日学习看到起点选择。
2. 从零开始后进入假名路线。
3. 直接选择 N3 后首页显示 N3，资料库仍能进入 N5。
4. 测评提交后刷新可恢复。
5. 完成测评结果页可接受推荐。
6. 390x844 移动端无水平滚动且主操作可见。

测试前使用专用数据库状态或仓储清理函数，保证用例互不依赖。

- [ ] **Step 3: 运行全部单元测试**

Run: `npm test`

Expected: 全部测试通过，无未处理 Promise 或 React act 警告。

- [ ] **Step 4: 运行 MySQL 迁移和验证**

Run:

```powershell
npm run db:migrate
npm run db:verify
npm run db:verify:daily-loop
npm run db:verify:n5-curriculum
npm run db:verify:n4-curriculum
npm run db:verify:n3-n1-curriculum
npm run db:verify:placement
```

Expected: 所有脚本退出码为 0。

- [ ] **Step 5: 运行生产构建**

Run: `npm run build`

Expected: Next.js production build 完成，placement、result 和 learning-path 路由均生成成功。

- [ ] **Step 6: 运行浏览器验收**

Run: `npm run e2e`

Expected: Chromium 项目全部通过。

- [ ] **Step 7: 使用浏览器插件人工检查**

打开 `http://localhost:3000`，检查：

- 桌面首页、测评、结果、设置、资料库和今日学习。
- 390x844 移动端。
- 无控制台错误。
- 无文字溢出、横向滚动、按钮重叠。
- 切换路线后已有当天会话不变化，次日或清理会话后新路线生效。

- [ ] **Step 8: 最终提交**

```powershell
git add scripts/verify-placement.ts package.json e2e/nihongo-path.spec.ts
git commit -m "test: verify placement learning path"
```

## 完成定义

- 新用户可以选择测评、从零开始或 N5 至 N1。
- 测评可恢复、幂等、保守推荐，并且不伪造掌握度。
- 所有等级可浏览，用户选择决定新课来源。
- 跳级产生主题级待确认，抽查遵守 1/2/3 上限。
- 到期复习和薄弱项始终优先。
- 切换等级不修改既有会话和历史学习证据。
- 全量 Vitest、MySQL 验证、生产构建和 Playwright 通过。
