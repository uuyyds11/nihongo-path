# V2 Phase 1 Learning Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the event-backed course, question, FSRS memory, mastery, and migration foundation while preserving the existing kana experience.

**Architecture:** Add versioned MySQL migrations and focused repositories around append-only answer events. Keep scheduling and mastery as pure domain modules; use `ts-fsrs` only through an adapter so persistence and UI never depend on library-specific objects. Existing kana APIs will call the new answer service and continue returning their current response shapes.

**Tech Stack:** Next.js 15, TypeScript, MySQL 8.4, mysql2/promise, ts-fsrs 5.2.3, Vitest.

---

## Repository Note

`E:\devlop\nihongo-path` is not currently a Git repository. Each task lists a proposed checkpoint commit, but the executor must not run `git init` or `git commit` unless the user separately approves repository initialization.

## File Structure

Create these focused units:

- `lib/learning/core-types.ts`: stable application domain types.
- `lib/learning/fsrs-scheduler.ts`: translation between stored memory state and `ts-fsrs`.
- `lib/learning/mastery.ts`: pure mastery evidence and transition rules.
- `lib/learning/answer-evaluation.ts`: deterministic answer checking and rating derivation.
- `lib/learning/answer-service.ts`: transaction orchestration and idempotency.
- `lib/db/migrations/index.ts`: migration runner.
- `lib/db/migrations/20260605-learning-core.ts`: Phase 1 schema.
- `lib/db/repositories/content-repository.ts`: course and question reads.
- `lib/db/repositories/learning-repository.ts`: memory, mastery, and answer-event writes.
- `lib/db/pool.ts`: environment-safe pool initialization shared by Next.js and `tsx` scripts.
- `lib/db/transaction.ts`: typed transaction helper.
- `lib/content/kana-learning-core.ts`: converts existing kana data into core seed records.
- `scripts/migrate-learning-core.ts`: explicit migration and seed command.
- `scripts/verify-learning-core.ts`: MySQL smoke verification.

Modify these existing units:

- `package.json`: add `ts-fsrs` and migration scripts.
- `lib/db/client.ts`: keep server-only query helpers while delegating pool initialization.
- `lib/db/seed.ts`: call the new idempotent core seed.
- Existing kana API routes: dual-write through the new answer service without changing public responses.

## Task 1: Install and Pin the FSRS Dependency

**Files:**

- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Add the package and scripts**

Update `package.json` with:

```json
{
  "scripts": {
    "db:migrate": "tsx scripts/migrate-learning-core.ts",
    "db:verify": "tsx scripts/verify-learning-core.ts"
  },
  "dependencies": {
    "ts-fsrs": "5.2.3"
  },
  "devDependencies": {
    "tsx": "4.20.6"
  }
}
```

Merge these keys into the existing sections; do not replace existing scripts or dependencies.

- [ ] **Step 2: Install exact versions**

Run:

```powershell
& 'E:\env\nodejs\npm.cmd' install ts-fsrs@5.2.3
& 'E:\env\nodejs\npm.cmd' install --save-dev tsx@4.20.6
```

Expected: both packages appear in `package.json`, `package-lock.json`, and `node_modules`.

- [ ] **Step 3: Verify the supported API**

Run:

```powershell
& 'E:\env\nodejs\node.exe' -e "import('ts-fsrs').then(m => console.log(typeof m.fsrs, typeof m.createEmptyCard, m.Rating.Good))"
```

Expected output contains `function function 3`.

**Proposed commit:** `build: add fsrs learning-core dependencies`

## Task 2: Define Stable Learning-Core Types

**Files:**

- Create: `lib/learning/core-types.ts`
- Test: `tests/learning/core-types.test.ts`

- [ ] **Step 1: Write the type-contract test**

Create `tests/learning/core-types.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { masteryRank, type MasteryLevel, type QuestionType } from "@/lib/learning/core-types";

describe("learning core contracts", () => {
  it("orders mastery levels from not started through mastered", () => {
    const levels: MasteryLevel[] = ["not_started", "learning", "familiar", "proficient", "mastered"];
    expect(levels.map((level) => masteryRank[level])).toEqual([0, 1, 2, 3, 4]);
  });

  it("supports the initial deterministic question types", () => {
    const types: QuestionType[] = [
      "multiple_choice",
      "typed_recall",
      "kana_spelling",
      "sentence_order",
      "grammar_gap",
      "kanji_reading",
      "audio_choice",
      "kana_pair",
      "speaking_self_rating",
    ];
    expect(new Set(types).size).toBe(9);
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run tests\learning\core-types.test.ts
```

Expected: FAIL because `core-types.ts` does not exist.

- [ ] **Step 3: Create the complete domain contract**

Create `lib/learning/core-types.ts`:

```ts
export type KnowledgeKind = "kana" | "vocabulary" | "kanji" | "grammar" | "listening" | "speaking";
export type SkillDimension = "vocabulary" | "kanji" | "grammar" | "listening" | "speaking";
export type QuestionType =
  | "multiple_choice"
  | "typed_recall"
  | "kana_spelling"
  | "sentence_order"
  | "grammar_gap"
  | "kanji_reading"
  | "audio_choice"
  | "kana_pair"
  | "speaking_self_rating";
export type MasteryLevel = "not_started" | "learning" | "familiar" | "proficient" | "mastered";
export type MemoryLearningState = "new" | "learning" | "review" | "relearning";
export type ReviewRating = "again" | "hard" | "good" | "easy";
export type EvaluationSource = "server" | "legacy_client";

export const masteryRank: Record<MasteryLevel, number> = {
  not_started: 0,
  learning: 1,
  familiar: 2,
  proficient: 3,
  mastered: 4,
};

export interface KnowledgeItemRecord {
  id: string;
  topicId: string;
  kind: KnowledgeKind;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  difficulty: number;
  primarySkill: SkillDimension;
  active: boolean;
}

export interface QuestionTemplateRecord {
  id: string;
  primaryKnowledgeItemId: string;
  questionType: QuestionType;
  prompt: Record<string, unknown>;
  answer: Record<string, unknown>;
  explanationId: string | null;
  difficulty: number;
  active: boolean;
}

export interface AnswerEvidence {
  isCorrect: boolean;
  evaluationSource: EvaluationSource;
  responseTimeMs: number;
  usedHint: boolean;
  uncertain: boolean;
  questionDifficulty: number;
  phase: "review" | "lesson" | "reinforcement" | "free_practice" | "migration";
}

export interface StoredMemoryState {
  userId: string;
  knowledgeItemId: string;
  dueAt: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  learningState: MemoryLearningState;
  lastReviewAt: string | null;
  lastRating: ReviewRating | null;
}

export interface MasteryEvidence {
  totalAttempts: number;
  correctAttempts: number;
  distinctQuestionTypes: number;
  delayedCorrectReviews: number;
  currentRetention: number;
  lastAttemptAt: string | null;
}

export interface MasteryStateRecord extends MasteryEvidence {
  userId: string;
  knowledgeItemId: string;
  level: MasteryLevel;
  score: number;
}
```

- [ ] **Step 4: Run the contract test**

Expected: PASS.

**Proposed commit:** `feat: define v2 learning-core contracts`

## Task 3: Add Versioned MySQL Migrations

**Files:**

- Create: `lib/db/migrations/20260605-learning-core.ts`
- Create: `lib/db/migrations/index.ts`
- Create: `lib/db/pool.ts`
- Modify: `lib/db/client.ts`
- Test: `tests/db/migration-shape.test.ts`
- Test: `tests/db/migration-runner.test.ts`

- [ ] **Step 1: Test migration identity and required tables**

Create `tests/db/migration-shape.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";

describe("learning core migration", () => {
  it("has a stable id and creates all phase-one tables", () => {
    expect(learningCoreMigration.id).toBe("20260605_learning_core");
    const sql = learningCoreMigration.statements.join("\n");
    for (const table of [
      "courses",
      "topics",
      "knowledge_items",
      "question_templates",
      "memory_states",
      "mastery_states",
      "answer_events",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
  });
});
```

- [ ] **Step 2: Create the migration**

Create `lib/db/migrations/20260605-learning-core.ts` exporting:

```ts
export const learningCoreMigration = {
  id: "20260605_learning_core",
  statements: [
    `CREATE TABLE IF NOT EXISTS courses (
      id VARCHAR(191) PRIMARY KEY,
      code VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(191) NOT NULL,
      description TEXT NOT NULL,
      targetLevel VARCHAR(32) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      createdAt DATETIME(3) NOT NULL,
      updatedAt DATETIME(3) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS topics (
      id VARCHAR(191) PRIMARY KEY,
      courseId VARCHAR(191) NOT NULL,
      code VARCHAR(64) NOT NULL,
      title VARCHAR(191) NOT NULL,
      description TEXT NOT NULL,
      orderIndex INT NOT NULL,
      prerequisiteTopicId VARCHAR(191),
      masteryWeightsJson JSON NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      UNIQUE KEY topics_course_code_unique (courseId, code),
      KEY topics_course_order_idx (courseId, orderIndex)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS knowledge_items (
      id VARCHAR(191) PRIMARY KEY,
      topicId VARCHAR(191) NOT NULL,
      kind VARCHAR(32) NOT NULL,
      slug VARCHAR(191) NOT NULL,
      title VARCHAR(191) NOT NULL,
      contentJson JSON NOT NULL,
      difficulty DECIMAL(5,2) NOT NULL,
      primarySkill VARCHAR(32) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      UNIQUE KEY knowledge_items_topic_slug_unique (topicId, slug),
      KEY knowledge_items_topic_kind_idx (topicId, kind)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS question_templates (
      id VARCHAR(191) PRIMARY KEY,
      primaryKnowledgeItemId VARCHAR(191) NOT NULL,
      questionType VARCHAR(64) NOT NULL,
      promptJson JSON NOT NULL,
      answerJson JSON NOT NULL,
      explanationId VARCHAR(191),
      difficulty DECIMAL(5,2) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      KEY question_templates_item_type_idx (primaryKnowledgeItemId, questionType)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS memory_states (
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      dueAt DATETIME(3) NOT NULL,
      stability DOUBLE NOT NULL,
      difficulty DOUBLE NOT NULL,
      elapsedDays INT NOT NULL,
      scheduledDays INT NOT NULL,
      reps INT NOT NULL,
      lapses INT NOT NULL,
      learningState VARCHAR(32) NOT NULL,
      lastReviewAt DATETIME(3),
      lastRating VARCHAR(16),
      updatedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (userId, knowledgeItemId),
      KEY memory_states_due_idx (userId, dueAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS mastery_states (
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      level VARCHAR(32) NOT NULL,
      score DECIMAL(6,3) NOT NULL,
      totalAttempts INT NOT NULL,
      correctAttempts INT NOT NULL,
      distinctQuestionTypes INT NOT NULL,
      delayedCorrectReviews INT NOT NULL,
      currentRetention DECIMAL(6,3) NOT NULL,
      lastAttemptAt DATETIME(3),
      updatedAt DATETIME(3) NOT NULL,
      PRIMARY KEY (userId, knowledgeItemId),
      KEY mastery_states_level_idx (userId, level)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS answer_events (
      id VARCHAR(191) PRIMARY KEY,
      idempotencyKey VARCHAR(191) NOT NULL UNIQUE,
      userId VARCHAR(191) NOT NULL,
      knowledgeItemId VARCHAR(191) NOT NULL,
      questionTemplateId VARCHAR(191),
      questionType VARCHAR(64) NOT NULL,
      phase VARCHAR(32) NOT NULL,
      evaluationSource VARCHAR(32) NOT NULL,
      isCorrect TINYINT(1) NOT NULL,
      responseTimeMs INT NOT NULL,
      usedHint TINYINT(1) NOT NULL,
      uncertain TINYINT(1) NOT NULL,
      rating VARCHAR(16) NOT NULL,
      answerJson JSON NOT NULL,
      resultJson JSON NOT NULL,
      occurredAt DATETIME(3) NOT NULL,
      KEY answer_events_user_item_idx (userId, knowledgeItemId, occurredAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ],
} as const;
```

- [ ] **Step 3: Create the migration runner**

Create `lib/db/migrations/index.ts` with `Migration`, `migrations`, and `runMigrations(pool)`. MySQL implicitly commits DDL, so do not wrap table creation in a transaction or claim that rollback can undo it. Serialize runners with a named advisory lock, keep every statement idempotent, and write the migration marker only after every statement succeeds:

```ts
import type { Pool, RowDataPacket } from "mysql2/promise";
import { learningCoreMigration } from "@/lib/db/migrations/20260605-learning-core";

export interface Migration {
  id: string;
  statements: readonly string[];
}

export const migrations: Migration[] = [learningCoreMigration];

export async function runMigrations(pool: Pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id VARCHAR(191) PRIMARY KEY,
    appliedAt DATETIME(3) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  const connection = await pool.getConnection();
  const lockName = "nihongo_path_schema_migrations";
  try {
    const [lockRows] = await connection.query<RowDataPacket[]>("SELECT GET_LOCK(?, 30) AS acquired", [lockName]);
    if (lockRows[0]?.acquired !== 1) throw new Error("Could not acquire migration lock");

    for (const migration of migrations) {
      const [rows] = await connection.execute<RowDataPacket[]>("SELECT id FROM schema_migrations WHERE id = ?", [migration.id]);
      if (rows.length > 0) continue;
      for (const statement of migration.statements) await connection.query(statement);
      await connection.execute("INSERT INTO schema_migrations (id, appliedAt) VALUES (?, ?)", [migration.id, new Date()]);
    }
  } finally {
    await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
    connection.release();
  }
}
```

Extend the migration-shape test to require `evaluationSource`, the advisory lock, and an insert of the migration marker after the DDL loop. Add a runner test with a fake connection proving reruns skip completed migrations and a failed statement never records the marker.

- [ ] **Step 4: Extract a script-safe pool and run migrations during initialization**

Move pool configuration and initialization from `lib/db/client.ts` into `lib/db/pool.ts`, which must not import `server-only`. Keep `import "server-only"` and the `queryRows`, `queryOne`, and `execute` helpers in `client.ts`, importing `getDb` from `pool.ts`. This lets Next.js retain its server boundary while `tsx` migration and verification scripts use the same pool.

In `lib/db/pool.ts`, import `runMigrations` and call it after legacy `schemaStatements`, before seeding:

```ts
for (const statement of schemaStatements) await pool.query(statement);
await runMigrations(pool);
await seedDatabase(pool);
```

- [ ] **Step 5: Run tests**

Expected: migration-shape and existing tests pass.

**Proposed commit:** `feat: add versioned learning-core schema`

## Task 4: Seed Kana as Stable Knowledge and Question Records

**Files:**

- Create: `lib/content/kana-learning-core.ts`
- Modify: `lib/db/seed.ts`
- Test: `tests/content/kana-learning-core.test.ts`

- [ ] **Step 1: Write content integrity tests**

Create `tests/content/kana-learning-core.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { kanaCoreSeed } from "@/lib/content/kana-learning-core";
import { allKana } from "@/lib/content/kana";

describe("kana learning-core seed", () => {
  it("creates one stable knowledge item per kana", () => {
    expect(kanaCoreSeed.knowledgeItems).toHaveLength(allKana.length);
    expect(new Set(kanaCoreSeed.knowledgeItems.map((item) => item.id)).size).toBe(allKana.length);
  });

  it("provides recognition, listening, and pair templates for every kana", () => {
    for (const item of kanaCoreSeed.knowledgeItems) {
      const types = kanaCoreSeed.questionTemplates
        .filter((template) => template.primaryKnowledgeItemId === item.id)
        .map((template) => template.questionType);
      expect(types).toEqual(expect.arrayContaining(["typed_recall", "audio_choice", "kana_pair"]));
    }
  });
});
```

- [ ] **Step 2: Create the deterministic seed projection**

Create `lib/content/kana-learning-core.ts` that exports `kanaCoreSeed` with:

```ts
import { allKana } from "@/lib/content/kana";
import type { KnowledgeItemRecord, QuestionTemplateRecord } from "@/lib/learning/core-types";

const topic = {
  id: "topic-kana-foundation",
  courseId: "course-n5",
  code: "kana-foundation",
  title: "五十音基础",
  description: "平假名、片假名、读音与基础发音。",
  orderIndex: 1,
  prerequisiteTopicId: null,
  masteryWeights: { vocabulary: 0, kanji: 0, grammar: 0, listening: 0.5, speaking: 0.5 },
};

const knowledgeItems: KnowledgeItemRecord[] = allKana.map((kana) => ({
  id: kana.id,
  topicId: topic.id,
  kind: "kana",
  slug: kana.id.replace(/^kana-/, ""),
  title: `${kana.hiragana} / ${kana.katakana}`,
  content: kana,
  difficulty: kana.soundType === "清音" ? 1 : 1.25,
  primarySkill: "listening",
  active: true,
}));

const questionTemplates: QuestionTemplateRecord[] = knowledgeItems.flatMap((item) => {
  const kana = item.content as typeof allKana[number];
  return [
    {
      id: `${item.id}-typed-recall`,
      primaryKnowledgeItemId: item.id,
      questionType: "typed_recall" as const,
      prompt: { hiragana: kana.hiragana, instruction: "输入罗马音" },
      answer: { accepted: [kana.romaji] },
      explanationId: null,
      difficulty: 1,
      active: true,
    },
    {
      id: `${item.id}-audio-choice`,
      primaryKnowledgeItemId: item.id,
      questionType: "audio_choice" as const,
      prompt: { audioKey: kana.audioKey, instruction: "选择对应假名" },
      answer: { accepted: [kana.hiragana, kana.katakana] },
      explanationId: null,
      difficulty: 1.1,
      active: true,
    },
    {
      id: `${item.id}-kana-pair`,
      primaryKnowledgeItemId: item.id,
      questionType: "kana_pair" as const,
      prompt: { hiragana: kana.hiragana, instruction: "选择对应片假名" },
      answer: { accepted: [kana.katakana] },
      explanationId: null,
      difficulty: 1.1,
      active: true,
    },
  ];
});

export const kanaCoreSeed = { topic, knowledgeItems, questionTemplates };
```

- [ ] **Step 3: Seed course, topic, knowledge, and templates idempotently**

Add an async `seedLearningCore(db: Pool)` in `lib/db/seed.ts`. Insert `course-n5`, `topic-kana-foundation`, every knowledge item, and every template using `INSERT ... ON DUPLICATE KEY UPDATE` for mutable content fields. Call it from `seedDatabase` after the legacy seed.

- [ ] **Step 4: Run content tests**

Expected: PASS with three templates for every kana.

**Proposed commit:** `feat: seed kana into v2 content model`

## Task 5: Create Transaction and Repository Boundaries

**Files:**

- Create: `lib/db/transaction.ts`
- Create: `lib/db/repositories/content-repository.ts`
- Create: `lib/db/repositories/learning-repository.ts`
- Create: `lib/db/repositories/legacy-kana.ts`
- Test: `tests/db/repository-mappers.test.ts`

- [ ] **Step 1: Test JSON and boolean row mapping**

Create mapper tests covering MySQL JSON returned as either strings or objects and `TINYINT` returned as numbers. The expected mapper output must match `KnowledgeItemRecord`, `QuestionTemplateRecord`, `StoredMemoryState`, and `MasteryStateRecord`.

- [ ] **Step 2: Add transaction helper**

Create `lib/db/transaction.ts`:

```ts
import type { PoolConnection } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";

export async function withTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const pool = await getDb();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
```

- [ ] **Step 3: Implement content repository**

Export these functions from `content-repository.ts`:

```ts
getKnowledgeItem(connection, knowledgeItemId): Promise<KnowledgeItemRecord | undefined>
getQuestionTemplate(connection, questionTemplateId): Promise<QuestionTemplateRecord | undefined>
listQuestionTemplatesForItem(connection, knowledgeItemId): Promise<QuestionTemplateRecord[]>
```

Use parameterized SQL and explicit row mappers. Do not return raw MySQL rows.

At the repository boundary, convert ISO timestamps to values accepted by MySQL `DATETIME(3)` and convert returned `Date` or string values back to ISO strings. Domain modules must not depend on the driver's date representation.

- [ ] **Step 4: Implement learning repository**

Export these functions from `learning-repository.ts`:

```ts
getAnswerEventByIdempotencyKey(connection, key)
insertAnswerEvent(connection, event)
getMemoryState(connection, userId, knowledgeItemId)
upsertMemoryState(connection, state)
getMasteryState(connection, userId, knowledgeItemId)
upsertMasteryState(connection, state)
listAnswerEventsForItem(connection, userId, knowledgeItemId)
```

Use `ON DUPLICATE KEY UPDATE` only for derived state tables. `answer_events` must remain append-only.

Map `resultJson` to and from a stable snapshot containing `eventId`, `isCorrect`, `rating`, `memory`, and `mastery`. This snapshot is the source of truth for duplicate idempotency responses; do not reconstruct the first response from mutable current state.

Move the existing kana progress, mistake, and pronunciation reads/writes into `legacy-kana.ts`. Every function must accept the same `PoolConnection` used by the learning-core answer service so compatibility writes can commit or roll back atomically with the new records.

- [ ] **Step 5: Run mapper tests and TypeScript**

Expected: tests and `tsc --noEmit` pass.

**Proposed commit:** `refactor: isolate learning-core persistence`

## Task 6: Implement Deterministic Answer Evaluation

**Files:**

- Create: `lib/learning/answer-evaluation.ts`
- Test: `tests/learning/answer-evaluation.test.ts`

- [ ] **Step 1: Write failing evaluation tests**

Cover:

```ts
expect(evaluateAnswer({ accepted: ["shi"] }, " SHI ")).toMatchObject({ isCorrect: true });
expect(evaluateAnswer({ accepted: ["し", "シ"] }, "し")).toMatchObject({ isCorrect: true });
expect(deriveReviewRating({ isCorrect: false, evaluationSource: "server", responseTimeMs: 800, usedHint: false, uncertain: false, questionDifficulty: 1, phase: "review" })).toBe("again");
expect(deriveReviewRating({ isCorrect: true, evaluationSource: "server", responseTimeMs: 16000, usedHint: true, uncertain: false, questionDifficulty: 1, phase: "review" })).toBe("hard");
expect(deriveReviewRating({ isCorrect: true, evaluationSource: "server", responseTimeMs: 2000, usedHint: false, uncertain: true, questionDifficulty: 1, phase: "review" })).toBe("again");
```

- [ ] **Step 2: Implement evaluator**

Create:

```ts
import type { AnswerEvidence, ReviewRating } from "@/lib/learning/core-types";

function normalize(value: unknown) {
  return String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase();
}

export function evaluateAnswer(answer: { accepted: unknown[] }, submitted: unknown) {
  const normalized = normalize(submitted);
  return {
    isCorrect: answer.accepted.some((candidate) => normalize(candidate) === normalized),
    normalizedAnswer: normalized,
  };
}

export function deriveReviewRating(evidence: AnswerEvidence): ReviewRating {
  if (!evidence.isCorrect || evidence.uncertain) return "again";
  if (evidence.usedHint || evidence.responseTimeMs > 12000) return "hard";
  if (evidence.responseTimeMs < 2500 && evidence.questionDifficulty >= 1.1 && evidence.phase === "review") return "easy";
  return "good";
}
```

- [ ] **Step 3: Run tests**

Expected: PASS.

**Proposed commit:** `feat: add deterministic answer evaluation`

## Task 7: Wrap ts-fsrs Behind an Application Adapter

**Files:**

- Create: `lib/learning/fsrs-scheduler.ts`
- Test: `tests/learning/fsrs-scheduler.test.ts`

- [ ] **Step 1: Write scheduler tests**

Test that:

- A new item rated `good` receives a future due date.
- `again` increments lapses for a review card.
- Stored state converts to and from a library card without losing stability, difficulty, reps, or lapses.
- Invalid scheduler output uses a one-day conservative fallback while preserving the answer.

- [ ] **Step 2: Implement rating and state mapping**

Create an adapter using only official exports:

```ts
import { createEmptyCard, fsrs, Rating, State, type Card } from "ts-fsrs";
import type { ReviewRating, StoredMemoryState } from "@/lib/learning/core-types";

const scheduler = fsrs();
const ratingMap = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} satisfies Record<ReviewRating, Rating>;

const stateToLibrary = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
} as const;

const stateFromLibrary = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "relearning",
} as const;
```

Export:

```ts
createInitialMemoryState(userId, knowledgeItemId, now)
scheduleReview(currentState, rating, now): StoredMemoryState
estimateRetention(state, now): number
```

Use `scheduler.next(card, now, ratingMap[rating])`. Persist dates as ISO strings. Catch library failures and return a fallback due at `now + 1 day` with the new answer reflected in reps/lapses.

- [ ] **Step 3: Run scheduler tests**

Expected: deterministic assertions use fixed UTC dates and pass.

**Proposed commit:** `feat: integrate fsrs scheduling adapter`

## Task 8: Implement Mastery Evidence and Transitions

**Files:**

- Create: `lib/learning/mastery.ts`
- Test: `tests/learning/mastery.test.ts`

- [ ] **Step 1: Write transition tests**

Cover these exact rules:

```ts
not_started -> learning after the first attempt
learning -> familiar at score >= 0.55 with at least 3 attempts
familiar -> proficient at score >= 0.72, 2 question types, and 1 delayed correct review
proficient -> mastered at score >= 0.85, 2 question types, 3 delayed correct reviews, and retention >= 0.85
any level above learning -> learning after retention < 0.45 or two consecutive failures
```

- [ ] **Step 2: Implement pure mastery calculation**

Export:

```ts
calculateMasteryScore(evidence): number
deriveMasteryLevel(evidence, previousLevel): MasteryLevel
applyAnswerToMastery(previousState, answerEvent, currentRetention): MasteryStateRecord
```

Use this score, clamped to `0..1`:

```ts
accuracy * 0.45 + questionTypeBreadth * 0.2 + delayedReviewEvidence * 0.2 + retention * 0.15
```

Where question breadth is capped at two types and delayed review evidence is capped at three correct delayed reviews.

- [ ] **Step 3: Run tests**

Expected: all five transitions and regression behavior pass.

**Proposed commit:** `feat: calculate evidence-based mastery`

## Task 9: Orchestrate Idempotent Answer Processing

**Files:**

- Create: `lib/learning/answer-service.ts`
- Test: `tests/learning/answer-service.test.ts`

- [ ] **Step 1: Define the service input and result**

Use:

```ts
export interface SubmitAnswerInput {
  idempotencyKey: string;
  userId: string;
  knowledgeItemId: string;
  questionTemplateId: string | null;
  questionType: QuestionType;
  phase: AnswerEvidence["phase"];
  evaluation:
    | { source: "server"; submittedAnswer: unknown; acceptedAnswers: unknown[] }
    | { source: "legacy_client"; isCorrect: boolean; submittedAnswer?: unknown };
  responseTimeMs: number;
  usedHint: boolean;
  uncertain: boolean;
  questionDifficulty: number;
  occurredAt: string;
}

export interface SubmitAnswerResult {
  eventId: string;
  duplicate: boolean;
  isCorrect: boolean;
  rating: ReviewRating;
  memory: StoredMemoryState;
  mastery: MasteryStateRecord;
}
```

- [ ] **Step 2: Write service tests with an in-memory repository fake**

Test:

- First submission writes one event and updates memory/mastery.
- Reusing the idempotency key returns the first result and writes nothing.
- Uncertain correct answer is rated `again`.
- A `legacy_client` submission records its source and uses compatibility correctness without passing through normal server answer matching.
- Scheduler or mastery derivation failure persists the answer with a conservative fallback state.
- A repository failure rolls back the event and all derived writes.

- [ ] **Step 3: Implement the orchestration**

Export a transaction-aware core function and a public wrapper:

```ts
processAnswerInTransaction(connection, input): Promise<SubmitAnswerResult>
submitAnswer(input, options?: {
  afterPersist?: (connection, result) => Promise<void>;
}): Promise<SubmitAnswerResult>
```

Within one `withTransaction` call:

1. Return the stored `resultJson` snapshot with `duplicate: true` if the idempotency key exists.
2. Evaluate the submitted answer.
3. Derive the review rating.
4. Load or create memory state.
5. Schedule the next memory state.
6. Load or create mastery state.
7. Apply the answer to mastery.
8. Insert the append-only answer event.
9. Upsert memory and mastery states.
10. If this is a new event, run the optional `afterPersist` callback using the same connection.
11. Return the stable result.

Generate `eventId` as `answer-${crypto.randomUUID()}`. Do not derive event identity from answer content.

Persist the stable result snapshot in `answer_events.resultJson` with `duplicate` omitted. First submission returns the snapshot plus `duplicate: false`; retries return the same snapshot plus `duplicate: true`, even if later answers have changed the current memory or mastery rows.

Normal V2 questions must use `evaluation.source = "server"`. The `legacy_client` branch exists only for Phase 1 routes whose current payload contains correctness but not the submitted answer; persist `evaluationSource` so these events remain distinguishable after the clients migrate. Catch calculation errors around scheduling and mastery and use conservative fallback states, but never catch repository or commit errors.

- [ ] **Step 4: Run service tests**

Expected: all idempotency and rollback tests pass.

**Proposed commit:** `feat: process answers transactionally`

## Task 10: Migrate Existing Kana Progress Conservatively

**Files:**

- Create: `lib/db/migrations/migrate-kana-progress.ts`
- Create: `scripts/migrate-learning-core.ts`
- Test: `tests/db/kana-progress-migration.test.ts`

- [ ] **Step 1: Write mapping tests**

Test legacy records map as follows:

- No attempts -> no derived state row.
- `learning` -> learning state, due now.
- `familiar` -> learning FSRS state and familiar mastery capped below proficient.
- `steady` or `mastered` -> review FSRS state with conservative seven-day stability, but mastery no higher than proficient until future delayed evidence.
- Wrong answers increase lapses and prevent mastered migration.

- [ ] **Step 2: Implement pure legacy mapping**

Export `mapLegacyKanaProgress(record, pronunciation, migratedAt)` returning memory and mastery states. Set `lastRating` from correctness balance and never mark migrated data as fully mastered. Do not create synthetic `answer_events`; migration provenance is the data-migration marker plus the derived rows' timestamps.

- [ ] **Step 3: Implement idempotent database migration**

Read `kana_mode_progress` and `pronunciation_progress`. For each kana, combine mode records into one conservative core state and upsert it only when no real Phase 1 `answer_events` exist for that user/item. Record completion in `schema_migrations` as `20260605_kana_progress_data`.

- [ ] **Step 4: Add explicit migration script**

Create `scripts/migrate-learning-core.ts`:

```ts
import { getDb } from "@/lib/db/pool";
import { migrateKanaProgress } from "@/lib/db/migrations/migrate-kana-progress";

const pool = await getDb();
const result = await migrateKanaProgress(pool, "local-user", new Date());
console.log(JSON.stringify(result, null, 2));
await pool.end();
```

- [ ] **Step 5: Run tests, then migrate MySQL**

Run:

```powershell
& 'E:\env\nodejs\npm.cmd' run db:migrate
```

Expected JSON includes migrated and skipped counts, and rerunning reports all records skipped without changing state.

**Proposed commit:** `feat: migrate legacy kana learning state`

## Task 11: Preserve Existing Kana API Contracts

**Files:**

- Modify: `app/api/practice/kana/route.ts`
- Modify: `app/api/practice/kana-mode/route.ts`
- Modify: `app/api/practice/pronunciation/route.ts`
- Test: `tests/api/kana-compatibility.test.ts`

- [ ] **Step 1: Extract compatibility input mapping**

Map existing payloads to `SubmitAnswerInput` with `evaluation.source = "legacy_client"` because current clients submit correctness rather than the raw answer:

- `kana` route uses `typed_recall` and phase `free_practice`.
- Kana recognition uses `typed_recall`.
- Listening uses `audio_choice`.
- Kana pair uses `kana_pair`.
- Pronunciation self-rating uses `speaking_self_rating`; `needs_practice` maps to incorrect/again and `steady` maps to correct/good.

Use `crypto.randomUUID()` as a fallback idempotency key for old clients, but accept `Idempotency-Key` request header when present. Keep validation that the referenced kana exists before opening the transaction.

- [ ] **Step 2: Dual-write through the answer service**

Call `submitAnswer()` with an `afterPersist` callback that performs the legacy upserts through `legacy-kana.ts` on the same `PoolConnection`. Do not perform a second standalone database call after `submitAnswer()` returns. Preserve current JSON response keys (`record`, `progress`, and `mistake`) so existing components do not change in Phase 1.

- [ ] **Step 3: Add compatibility tests**

Mock the answer service and verify every existing route produces the expected core mapping while preserving response shape. Add an integration-style service test proving a legacy write failure rolls back the answer event, memory state, and mastery state together.

- [ ] **Step 4: Run API and existing tests**

Expected: old kana tests remain green and new compatibility tests pass.

**Proposed commit:** `feat: connect kana APIs to learning core`

## Task 12: Add MySQL Verification and Full Phase Check

**Files:**

- Create: `scripts/verify-learning-core.ts`
- Modify: `.gitignore` only if test artifacts require it

- [ ] **Step 1: Implement verification script**

The script must:

1. Initialize the database.
2. Assert `course-n5` and `topic-kana-foundation` exist.
3. Assert knowledge-item count equals `allKana.length`.
4. Assert every kana has three question templates.
5. Submit one fixed test answer with idempotency key `verify-learning-core-kana-a`.
6. Submit the same answer again and assert `duplicate === true`.
7. Assert exactly one answer event exists for the key.
8. Print memory due date and mastery level.
9. Close the pool.

Exit with a nonzero code on any failed assertion.

- [ ] **Step 2: Run the complete unit suite**

Run:

```powershell
& 'E:\env\nodejs\node.exe' node_modules\vitest\vitest.mjs run
```

Expected: all existing and Phase 1 tests pass.

- [ ] **Step 3: Run TypeScript**

```powershell
& 'E:\env\nodejs\node.exe' node_modules\typescript\bin\tsc --noEmit
```

Expected: exit code 0.

- [ ] **Step 4: Run MySQL verification**

```powershell
& 'E:\env\nodejs\npm.cmd' run db:verify
```

Expected: prints `duplicate: true`, a future due date, and a non-`not_started` mastery level.

- [ ] **Step 5: Run production build**

```powershell
$env:Path = 'E:\env\nodejs;' + $env:Path
& 'C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' node_modules\next\dist\bin\next build
```

Expected: build succeeds with all current routes.

- [ ] **Step 6: Smoke-test existing kana flow**

Start the app and verify:

- `/`, `/kana`, `/review`, and `/today` return 200.
- One kana-mode answer updates both `kana_mode_progress` and `answer_events`.
- Refreshing `/kana` preserves visible progress.

**Proposed commit:** `test: verify v2 learning core end to end`

## Phase 1 Completion Checklist

- [ ] All tests pass.
- [ ] MySQL migration is idempotent.
- [ ] Existing kana content and UI remain usable.
- [ ] Existing progress is conservatively migrated.
- [ ] New answers are append-only and idempotent.
- [ ] FSRS is isolated behind `fsrs-scheduler.ts`.
- [ ] Mastery is derived from evidence, not lesson completion.
- [ ] Production build succeeds.
- [ ] No Phase 2 UI or daily-session tables are introduced early.

## Sources

- Official `ts-fsrs` repository and current API: https://github.com/open-spaced-repetition/ts-fsrs
- Approved product specification: `docs/superpowers/specs/2026-06-05-nihongo-path-v2-design.md`
