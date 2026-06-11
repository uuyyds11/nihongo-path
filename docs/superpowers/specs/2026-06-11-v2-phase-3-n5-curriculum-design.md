# Nihongo Path V2 Phase 3 Initial N5 Curriculum Design

## Goal

Phase 3 expands Nihongo Path from kana-only practice into a curated JLPT N5 course. A learner should be able to study three coherent real-life topics through the existing daily session, review the resulting memory states, and inspect the lesson material in the library.

The three topics are:

1. Greetings and self-introduction.
2. Numbers and time.
3. Family and daily life.

Phase 3 does not add placement assessment, experience points, levels, badges, weekly challenges, or the full route mastery dashboard. Those remain Phase 4.

## Delivery Strategy

All three topics are delivered in this phase. Each topic is a complete independent teaching sequence rather than a loose collection of words.

Every topic includes:

1. Ordered lesson units.
2. Vocabulary knowledge items.
3. A small set of useful kanji.
4. Grammar patterns.
5. Listening expressions represented by stable curated text and audio keys.
6. Speaking prompts that use playback and self-rating later, while remaining valid tracked content now.
7. Explanations and examples.
8. Confusion links for likely beginner mistakes.
9. At least two active question types for every tracked knowledge item.

Canonical answers are stored with the content. Runtime AI generation is not used.

## Topic Structure

### Greetings and Self-introduction

The learner progresses from greeting someone to giving a short polite introduction.

Lesson sequence:

1. Basic greetings: おはようございます, こんにちは, こんばんは.
2. Introducing oneself: わたし, 名前, 学生, 先生.
3. Polite identity sentences: `A は B です`.
4. Asking and answering names: `お名前は何ですか`.
5. Short listening and speaking exchange.

### Numbers and Time

The learner reads common numbers and tells simple clock times.

Lesson sequence:

1. Numbers 1-10 and the kanji 一, 二, 三.
2. Tens and common number combinations.
3. Clock hours using 時.
4. Asking the time: `今何時ですか`.
5. Short schedule listening and speaking exchange.

### Family and Daily Life

The learner identifies close family members and describes a few daily actions.

Lesson sequence:

1. Family words: 家族, 父, 母, 兄, 姉.
2. Daily verbs: 起きます, 食べます, 行きます, 帰ります.
3. Object and destination particles: を and に.
4. Simple daily schedule sentences.
5. Short family and routine listening and speaking exchange.

## Content Model

The existing hierarchy becomes:

`Course -> Topic -> Lesson unit -> Knowledge item -> Question template`

Add these persisted curriculum records:

### `lesson_units`

Fields:

1. `id`
2. `topicId`
3. `code`
4. `title`
5. `description`
6. `orderIndex`
7. `estimatedMinutes`
8. `active`

### `lesson_unit_items`

Connects ordered knowledge items to a lesson.

Fields:

1. `lessonUnitId`
2. `knowledgeItemId`
3. `orderIndex`
4. `role`: `teach`, `example`, or `practice`

### `explanations`

Stores deterministic teaching copy.

Fields:

1. `id`
2. `knowledgeItemId`
3. `title`
4. `summary`
5. `detail`
6. `examplesJson`

### `confusion_links`

Stores curated relationships between commonly confused items.

Fields:

1. `id`
2. `sourceKnowledgeItemId`
3. `targetKnowledgeItemId`
4. `reason`
5. `contrast`

Topic, knowledge item, and question template records continue using the Phase 1 tables.

## Source Content

Curriculum source files are TypeScript data modules. They are the reviewed canonical source and are seeded idempotently into MySQL.

Each topic module exports one `CurriculumTopicDefinition` containing:

1. Topic metadata.
2. Lesson units.
3. Knowledge items.
4. Question templates.
5. Explanations.
6. Confusion links.

A curriculum validator runs in tests and before seeding. It rejects:

1. Duplicate identifiers.
2. Broken item, lesson, explanation, or confusion references.
3. Missing accepted answers.
4. Missing examples or explanations.
5. Fewer than two question types for a tracked item.
6. Duplicate question types for the same item.
7. Empty lessons or non-contiguous lesson ordering.

## Question Design

Question types use the existing Phase 1 union:

1. Vocabulary: `multiple_choice`, `typed_recall`, `kana_spelling`, or `audio_choice`.
2. Kanji: `multiple_choice`, `kanji_reading`, or `typed_recall`.
3. Grammar: `grammar_gap`, `sentence_order`, or `multiple_choice`.
4. Listening: `audio_choice` plus `typed_recall`.
5. Speaking: `speaking_self_rating` plus a recognition or sentence-order check.

Choice questions store curated choices in `promptJson`. Accepted answers stay in `answerJson.accepted`.

The Phase 3 UI may render all question types through typed input initially, but prompt data must be complete enough for richer controls later.

## Daily Session Integration

The planner continues to schedule due reviews first.

For new lesson work:

1. Prefer the earliest active topic with unattempted items.
2. Respect topic and lesson ordering.
3. Keep a session's new material within one lesson unit when possible.
4. Add reinforcement using a second question type from the same focus items.
5. Do not mix unrelated topics merely to fill the time budget.
6. If review pressure fills the budget, produce a review-only session.

Kana remains a valid prerequisite foundation, but Phase 3 does not block N5 content behind a newly built placement or route-locking system.

## Library Experience

The library becomes a curriculum browser rather than a flat word list.

The main library page shows:

1. Kana foundation.
2. The three N5 topics in order.
3. Lesson count and tracked item count.
4. A concise topic outcome.

Each topic page shows:

1. Topic purpose.
2. Ordered lesson units.
3. Vocabulary, kanji, grammar, listening, and speaking content grouped by lesson.
4. Curated explanation summaries and examples.
5. Confusion notes where relevant.
6. A command to start or resume today's session.

Phase 3 does not show invented mastery percentages. Phase 4 will add evidence-backed route progress.

## Repository and API Boundaries

Add curriculum repository functions to:

1. List active topics and lesson units.
2. Load a complete topic detail.
3. Load the next lesson's knowledge item ids for the planner.

Library pages can call server-side repository or service functions directly. No new public mutation API is required for content browsing.

The existing session APIs remain the learning mutation surface.

## Error Handling

1. Invalid curriculum prevents seeding and fails tests with the offending identifier.
2. Broken database references fail the verification script.
3. Missing optional audio playback does not hide the text-backed listening item.
4. If a lesson has no available question template, the planner skips that item and continues within the same lesson.
5. Library pages show a clear unavailable state instead of silently rendering an empty topic.

## Testing

Tests cover:

1. Curriculum validation rules.
2. Exact topic and lesson ordering.
3. Minimum question-type coverage.
4. Stable answers and explanation references.
5. Idempotent schema migration and seed behavior.
6. Repository mapping for topic detail.
7. Planner selection of one ordered lesson at a time.
8. Daily sessions containing N5 items after kana content has learning evidence.
9. MySQL counts and broken-reference checks.
10. Production build and browser smoke for `/library`, all three topic pages, `/today`, and `/kana`.

## Acceptance Criteria

Phase 3 is complete when:

1. MySQL contains the three active N5 topics and their ordered lessons.
2. Each tracked item has at least two active question types.
3. Each lesson has curated explanations and examples.
4. All identifiers and references pass validation.
5. The daily planner can introduce one coherent N5 lesson and reinforce it.
6. Incorrect N5 answers use the existing delayed transformed retry.
7. The library exposes all three topics and their lesson sequences.
8. Existing kana learning remains usable.
9. Unit tests, TypeScript, MySQL verification, production build, and browser smoke checks pass.
