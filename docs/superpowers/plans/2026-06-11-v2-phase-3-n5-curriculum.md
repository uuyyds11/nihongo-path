# V2 Phase 3 Initial N5 Curriculum Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver three curated N5 topics that seed into MySQL, appear in the library, and enter the existing adaptive daily session in coherent lesson order.

**Architecture:** Canonical curriculum lives in validated TypeScript modules and is seeded idempotently into the existing learning-core tables plus four curriculum structure tables. Repository functions expose topic detail and next-lesson item ids; the session planner consumes ordered curriculum input without moving scheduling logic into React.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, MySQL 8.4, mysql2, Vitest, Tailwind CSS 4.

---

## File Structure

- Create `lib/curriculum/types.ts`: curriculum source types.
- Create `lib/curriculum/validate.ts`: pure curriculum validation.
- Create `lib/curriculum/helpers.ts`: deterministic content constructors.
- Create `lib/curriculum/topics/greetings.ts`: greetings and self-introduction content.
- Create `lib/curriculum/topics/numbers-time.ts`: numbers and time content.
- Create `lib/curriculum/topics/family-daily-life.ts`: family and daily-life content.
- Create `lib/curriculum/index.ts`: ordered Phase 3 curriculum export.
- Create `lib/db/migrations/20260611-n5-curriculum.ts`: lesson, explanation, and confusion tables.
- Modify `lib/db/migrations/index.ts`: register the migration.
- Modify `lib/db/seed.ts`: validate and seed all curriculum records.
- Create `lib/db/repositories/curriculum-repository.ts`: curriculum read models and planner queries.
- Modify `lib/learning/session-service.ts`: load ordered curriculum planning input.
- Modify `lib/learning/session-planner.ts`: keep new work inside one next lesson.
- Modify `app/library/page.tsx`: render topic overview.
- Create `app/library/[topicCode]/page.tsx`: render topic lesson detail.
- Create `components/library/topic-overview.tsx`: curriculum overview rows.
- Create `components/library/topic-detail.tsx`: lesson and explanation presentation.
- Create `scripts/verify-n5-curriculum.ts`: real MySQL verification.
- Modify `package.json`: add `db:verify:n5-curriculum`.

## Task 1: Curriculum Domain and Validation

**Files:**

- Create: `lib/curriculum/types.ts`
- Create: `lib/curriculum/validate.ts`
- Test: `tests/curriculum/validation.test.ts`

- [ ] **Step 1: Write failing validation tests**

Create tests that construct a minimal valid topic and assert:

```ts
expect(validateCurriculum([topic])).toEqual([]);
expect(validateCurriculum([topic, topic])).toContainEqual(
  expect.objectContaining({ code: "duplicate_id", id: topic.topic.id }),
);
expect(validateCurriculum([withOneTemplate(topic)])).toContainEqual(
  expect.objectContaining({ code: "insufficient_question_types" }),
);
expect(validateCurriculum([withBrokenLessonReference(topic)])).toContainEqual(
  expect.objectContaining({ code: "broken_reference" }),
);
expect(validateCurriculum([withMissingAcceptedAnswer(topic)])).toContainEqual(
  expect.objectContaining({ code: "missing_answer" }),
);
```

- [ ] **Step 2: Run the failing test**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\curriculum\validation.test.ts
```

Expected: FAIL because the curriculum modules do not exist.

- [ ] **Step 3: Add curriculum source types**

Define:

```ts
export interface CurriculumLessonDefinition {
  id: string;
  topicId: string;
  code: string;
  title: string;
  description: string;
  orderIndex: number;
  estimatedMinutes: number;
  active: boolean;
  items: Array<{
    knowledgeItemId: string;
    orderIndex: number;
    role: "teach" | "example" | "practice";
  }>;
}

export interface CurriculumExplanationDefinition {
  id: string;
  knowledgeItemId: string;
  title: string;
  summary: string;
  detail: string;
  examples: Array<{ japanese: string; reading?: string; meaning: string }>;
}

export interface CurriculumConfusionDefinition {
  id: string;
  sourceKnowledgeItemId: string;
  targetKnowledgeItemId: string;
  reason: string;
  contrast: string;
}

export interface CurriculumTopicDefinition {
  topic: {
    id: string;
    courseId: "course-n5";
    code: string;
    title: string;
    description: string;
    orderIndex: number;
    prerequisiteTopicId: string | null;
    masteryWeights: Record<SkillDimension, number>;
    active: boolean;
  };
  lessons: CurriculumLessonDefinition[];
  knowledgeItems: KnowledgeItemRecord[];
  questionTemplates: QuestionTemplateRecord[];
  explanations: CurriculumExplanationDefinition[];
  confusionLinks: CurriculumConfusionDefinition[];
}
```

- [ ] **Step 4: Implement validation**

Export:

```ts
export type CurriculumValidationCode =
  | "duplicate_id"
  | "broken_reference"
  | "missing_answer"
  | "missing_explanation"
  | "insufficient_question_types"
  | "duplicate_question_type"
  | "empty_lesson"
  | "invalid_order";

export interface CurriculumValidationIssue {
  code: CurriculumValidationCode;
  id: string;
  message: string;
}

export function validateCurriculum(
  topics: CurriculumTopicDefinition[],
): CurriculumValidationIssue[];

export function assertValidCurriculum(topics: CurriculumTopicDefinition[]): void;
```

Validation must collect all issues deterministically and sort them by `code`, then `id`.

- [ ] **Step 5: Run tests and commit**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\curriculum\validation.test.ts
```

Expected: PASS.

Commit:

```powershell
git add lib\curriculum\types.ts lib\curriculum\validate.ts tests\curriculum\validation.test.ts
git commit -m "feat: validate n5 curriculum content"
```

## Task 2: Curriculum Schema Migration

**Files:**

- Create: `lib/db/migrations/20260611-n5-curriculum.ts`
- Modify: `lib/db/migrations/index.ts`
- Test: `tests/db/n5-curriculum-migration-shape.test.ts`

- [ ] **Step 1: Write failing migration shape tests**

Assert migration ids are:

```ts
[
  "20260605_learning_core",
  "20260610_daily_loop",
  "20260611_n5_curriculum",
]
```

Assert SQL contains `lesson_units`, `lesson_unit_items`, `explanations`, `confusion_links`, unique topic lesson codes, ordered lesson items, and source-target indexes.

- [ ] **Step 2: Run the failing tests**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\db\n5-curriculum-migration-shape.test.ts tests\db\migration-runner.test.ts
```

Expected: FAIL because the migration is missing.

- [ ] **Step 3: Add and register the migration**

Use id `20260611_n5_curriculum`. Required constraints:

```sql
UNIQUE KEY lesson_units_topic_code_unique (topicId, code)
UNIQUE KEY lesson_units_topic_order_unique (topicId, orderIndex)
PRIMARY KEY (lessonUnitId, knowledgeItemId)
UNIQUE KEY lesson_unit_items_order_unique (lessonUnitId, orderIndex)
UNIQUE KEY explanations_item_unique (knowledgeItemId)
UNIQUE KEY confusion_links_pair_unique (sourceKnowledgeItemId, targetKnowledgeItemId)
```

- [ ] **Step 4: Run tests and commit**

Expected: migration tests PASS.

Commit:

```powershell
git add lib\db\migrations\20260611-n5-curriculum.ts lib\db\migrations\index.ts tests\db\n5-curriculum-migration-shape.test.ts tests\db\migration-runner.test.ts
git commit -m "feat: add n5 curriculum schema"
```

## Task 3: Greetings and Self-introduction Topic

**Files:**

- Create: `lib/curriculum/helpers.ts`
- Create: `lib/curriculum/topics/greetings.ts`
- Test: `tests/curriculum/greetings.test.ts`

- [ ] **Step 1: Write topic tests**

Assert:

1. Topic code is `greetings-self-introduction`, order is 2, prerequisite is kana foundation.
2. Five lessons have contiguous order indexes.
3. Content contains greetings, `わたし`, `名前`, `学生`, `先生`, `です`, topic `は`, and `お名前は何ですか`.
4. Every item has an explanation and at least two question types.
5. The topic passes `validateCurriculum`.

- [ ] **Step 2: Run the failing test**

Expected: module missing.

- [ ] **Step 3: Add deterministic helpers**

Add constructors for vocabulary, kanji, grammar, listening, speaking, explanation, and common question templates. Helpers must receive stable ids and all answer data; they must not infer translations or call external services.

- [ ] **Step 4: Add the complete greetings topic**

Use five lessons:

1. `greetings`: three polite greetings.
2. `identity-words`: わたし, 名前, 学生, 先生.
3. `identity-sentences`: `A は B です`.
4. `asking-names`: `お名前は何ですか` and polite answers.
5. `introduction-exchange`: listening and speaking exchange.

Include confusion links for `は` written form versus `wa` pronunciation, and 学生 versus 先生.

- [ ] **Step 5: Run tests and commit**

Commit:

```powershell
git add lib\curriculum\helpers.ts lib\curriculum\topics\greetings.ts tests\curriculum\greetings.test.ts
git commit -m "feat: add n5 greetings curriculum"
```

## Task 4: Numbers and Time Topic

**Files:**

- Create: `lib/curriculum/topics/numbers-time.ts`
- Test: `tests/curriculum/numbers-time.test.ts`

- [ ] **Step 1: Write topic tests**

Assert five ordered lessons, numbers 1-10, kanji 一/二/三/時, `今何時ですか`, stable time examples, two question types per item, and zero validation issues.

- [ ] **Step 2: Run the failing test**

Expected: module missing.

- [ ] **Step 3: Add the complete topic**

Lessons:

1. Numbers 1-5.
2. Numbers 6-10 and 一/二/三.
3. Tens and number combinations.
4. Clock hours and 時.
5. Asking and answering the time.

Add confusion links for 四 (`よん`/`し`), 七 (`なな`/`しち`), and 九 (`きゅう`/`く`), with the course's preferred beginner readings explicit in accepted answers.

- [ ] **Step 4: Run tests and commit**

Commit:

```powershell
git add lib\curriculum\topics\numbers-time.ts tests\curriculum\numbers-time.test.ts
git commit -m "feat: add n5 numbers and time curriculum"
```

## Task 5: Family and Daily Life Topic

**Files:**

- Create: `lib/curriculum/topics/family-daily-life.ts`
- Create: `lib/curriculum/index.ts`
- Test: `tests/curriculum/family-daily-life.test.ts`
- Test: `tests/curriculum/catalog.test.ts`

- [ ] **Step 1: Write topic and catalog tests**

Assert family vocabulary, daily verbs, `を`, destination/time `に`, five lessons, ordered catalog topic codes, globally unique ids, and zero validation issues across all three topics.

- [ ] **Step 2: Run failing tests**

Expected: modules missing.

- [ ] **Step 3: Add the complete topic**

Lessons:

1. 家族, 父, 母, 兄, 姉.
2. 起きます and 食べます.
3. 行きます and 帰ります.
4. Object `を` and destination/time `に`.
5. Family and routine exchange.

Add confusion links for `を` versus `に`, and `行きます` versus `帰ります`.

- [ ] **Step 4: Export ordered catalog**

Export:

```ts
export const n5Curriculum = [
  greetingsTopic,
  numbersTimeTopic,
  familyDailyLifeTopic,
] as const;
```

Call `assertValidCurriculum(n5Curriculum)` in tests and before seeding, not at module import time.

- [ ] **Step 5: Run tests and commit**

Commit:

```powershell
git add lib\curriculum\topics\family-daily-life.ts lib\curriculum\index.ts tests\curriculum\family-daily-life.test.ts tests\curriculum\catalog.test.ts
git commit -m "feat: add n5 family and daily life curriculum"
```

## Task 6: Curriculum Seed and Repository

**Files:**

- Modify: `lib/db/seed.ts`
- Create: `lib/db/repositories/curriculum-repository.ts`
- Test: `tests/db/curriculum-seed.test.ts`
- Test: `tests/db/curriculum-repository.test.ts`

- [ ] **Step 1: Write failing seed and mapper tests**

Verify the seed:

1. Calls validation before writes.
2. Upserts topics, lesson units, lesson items, knowledge items, templates, explanations, and confusion links.
3. Serializes JSON with `JSON.stringify`.

Verify repository mappers parse JSON and return lesson units ordered by `orderIndex`.

- [ ] **Step 2: Run failing tests**

Expected: repository missing and seed assertions failing.

- [ ] **Step 3: Seed the catalog idempotently**

Add `seedN5Curriculum(pool)` and call it from `seedDatabase()` after `seedLearningCore()`.

Every table uses `INSERT ... ON DUPLICATE KEY UPDATE`; remove stale Phase 3 lesson-item joins for each lesson before reinserting current ordered joins.

- [ ] **Step 4: Add repository functions**

Export:

```ts
export async function listCurriculumTopics(
  connection: PoolConnection,
): Promise<CurriculumTopicSummary[]>;

export async function getCurriculumTopicDetail(
  connection: PoolConnection,
  topicCode: string,
): Promise<CurriculumTopicDetail | undefined>;

export async function getNextCurriculumLesson(
  connection: PoolConnection,
  userId: string,
): Promise<{ lessonId: string; topicId: string; knowledgeItemIds: string[] } | undefined>;
```

`getNextCurriculumLesson` selects the earliest lesson containing at least one active item without a mastery row for the user, while preserving all item order.

- [ ] **Step 5: Run tests and commit**

Commit:

```powershell
git add lib\db\seed.ts lib\db\repositories\curriculum-repository.ts tests\db\curriculum-seed.test.ts tests\db\curriculum-repository.test.ts
git commit -m "feat: seed and query n5 curriculum"
```

## Task 7: Ordered Curriculum Session Planning

**Files:**

- Modify: `lib/learning/session-planner.ts`
- Modify: `lib/learning/session-service.ts`
- Test: `tests/learning/session-planner.test.ts`
- Test: `tests/learning/session-service.test.ts`

- [ ] **Step 1: Add failing planner tests**

Extend `PlanDailySessionInput` with:

```ts
nextLessonItemIds: string[];
```

Assert:

1. Due and weak items still come first.
2. Lesson tasks use `nextLessonItemIds` order.
3. New lesson work does not spill into unrelated active items.
4. Reinforcement uses alternate templates for items introduced in that lesson.
5. Review-only behavior remains unchanged.

- [ ] **Step 2: Run failing tests**

Expected: type and behavior failures.

- [ ] **Step 3: Update production planning input**

`loadPlanningInput()` calls `getNextCurriculumLesson()` and passes its item ids. If no N5 lesson remains, fall back to active kana items so existing behavior remains usable.

- [ ] **Step 4: Implement ordered planning**

Lesson candidates are `nextLessonItemIds` filtered to active known items. Do not fill unused lesson budget from other topics. Reinforcement can only use due/weak focus items or items introduced in the selected lesson.

- [ ] **Step 5: Run tests and commit**

Commit:

```powershell
git add lib\learning\session-planner.ts lib\learning\session-service.ts tests\learning\session-planner.test.ts tests\learning\session-service.test.ts
git commit -m "feat: schedule ordered n5 lessons"
```

## Task 8: Curriculum Library UI

**Files:**

- Modify: `app/library/page.tsx`
- Create: `app/library/[topicCode]/page.tsx`
- Create: `components/library/topic-overview.tsx`
- Create: `components/library/topic-detail.tsx`
- Modify: `lib/app-data.ts`

- [ ] **Step 1: Add server-side curriculum data functions**

Add:

```ts
export async function getCurriculumLibraryData(): Promise<{
  kanaCount: number;
  topics: CurriculumTopicSummary[];
}>;

export async function getCurriculumTopicPageData(
  topicCode: string,
): Promise<CurriculumTopicDetail | undefined>;
```

Use `getDb()`, acquire one connection, call repository functions, release the connection without ending the shared pool.

- [ ] **Step 2: Build the overview**

Replace the flat N5 vocabulary/grammar cards with one unframed ordered curriculum list. Each topic row includes title, outcome, lesson count, item count, and a `查看课程` link.

- [ ] **Step 3: Build topic detail**

Use a two-column desktop layout with lesson navigation and lesson content. Render explanation summaries, examples, content-type labels, and confusion notes. Keep mobile single-column and avoid nested cards.

- [ ] **Step 4: Add not-found behavior**

Call `notFound()` for unknown topic codes. Do not render an empty page.

- [ ] **Step 5: Run checks and commit**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\typescript\bin\tsc --noEmit
$env:Path = 'E:\env\nodejs;' + $env:Path
& 'E:\env\nodejs\node.exe' node_modules\next\dist\bin\next build
```

Commit:

```powershell
git add app\library components\library lib\app-data.ts
git commit -m "feat: browse n5 curriculum"
```

## Task 9: End-to-End Curriculum Verification

**Files:**

- Create: `scripts/verify-n5-curriculum.ts`
- Modify: `package.json`

- [ ] **Step 1: Add verification script**

The script must:

1. Load `.env.local`.
2. Initialize migrations and seed data through `getDb()`.
3. Assert exactly three Phase 3 topics.
4. Assert five lessons per topic.
5. Assert every active item has at least two distinct active question types.
6. Assert every item has one explanation.
7. Assert all lesson, explanation, and confusion references resolve.
8. Create a session for `verify-n5-curriculum-user`.
9. Assert lesson tasks come from one N5 lesson in order.
10. Submit one incorrect N5 answer and assert one transformed retry.
11. Print counts and close the pool.

- [ ] **Step 2: Add npm script**

Add:

```json
"db:verify:n5-curriculum": "\"E:\\env\\nodejs\\node.exe\" node_modules/tsx/dist/cli.mjs scripts/verify-n5-curriculum.ts"
```

- [ ] **Step 3: Run all checks**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run
& 'E:\env\nodejs\node.exe' node_modules\typescript\bin\tsc --noEmit
& 'E:\env\nodejs\npm.cmd' run db:verify
& 'E:\env\nodejs\npm.cmd' run db:verify:daily-loop
& 'E:\env\nodejs\npm.cmd' run db:verify:n5-curriculum
$env:Path = 'E:\env\nodejs;' + $env:Path
& 'E:\env\nodejs\node.exe' node_modules\next\dist\bin\next build
```

Expected: all pass.

- [ ] **Step 4: Browser smoke**

Verify:

1. `/library` lists all three topics.
2. Each topic detail route loads five ordered lessons.
3. `/today` can load an N5 task and show feedback.
4. `/kana` still loads.
5. No console errors occur.

- [ ] **Step 5: Commit**

```powershell
git add package.json scripts\verify-n5-curriculum.ts
git commit -m "test: verify n5 curriculum end to end"
```

## Phase 3 Completion Checklist

- [ ] Three curated N5 topics are active.
- [ ] Each topic contains five coherent lesson units.
- [ ] Every tracked item has at least two active question types.
- [ ] Every tracked item has curated explanation content.
- [ ] Confusion links resolve to real items.
- [ ] Curriculum validation rejects malformed content.
- [ ] Seeding is idempotent.
- [ ] Daily planning keeps new work within one lesson.
- [ ] Incorrect N5 answers use delayed transformed retry.
- [ ] Library overview and detail pages are usable.
- [ ] Kana learning remains usable.
- [ ] Tests, TypeScript, MySQL verification, production build, and browser smoke pass.
