# Nihongo Path V2 Roadmap

> **For agentic workers:** Implement each phase from its own detailed plan. Do not combine phases into one unreviewed change set.

**Goal:** Deliver Nihongo Path V2 as four independently usable and testable increments.

**Architecture:** Keep the existing Next.js App Router and MySQL application. Establish the event-backed learning core first, then build the daily session UI, curated N5 content, and growth surfaces on top of stable domain APIs.

**Tech Stack:** Next.js 15, React 19, TypeScript, MySQL 8.4, mysql2, ts-fsrs, Vitest, Playwright.

---

## Phase 1: Learning Core

Detailed plan: `docs/superpowers/plans/2026-06-05-v2-phase-1-learning-core.md`

Delivers:

- Versioned MySQL migrations.
- Course, topic, lesson, knowledge-item, and question-template models.
- Append-only answer events with idempotency keys.
- FSRS memory-state adapter using `ts-fsrs`.
- Five-level mastery calculation.
- Repository and transaction boundaries.
- Migration of existing kana content and progress.
- Compatibility updates for existing kana APIs.

Exit criteria:

- Existing kana screens remain usable.
- Repeated answer submissions do not duplicate progress.
- Memory scheduling and mastery transitions are deterministic and tested.
- The learning state can be rebuilt from stored answer events.

## Phase 2: Daily Learning Loop

Future detailed plan: `docs/superpowers/plans/2026-06-05-v2-phase-2-daily-loop.md`

Delivers:

- Redesigned home page.
- Adaptive daily planner with 10, 15, and 20 minute budgets.
- Persisted study sessions and ordered tasks.
- Warm-up, lesson, reinforcement, and summary flow.
- Layered answer feedback and delayed transformed retry.
- Session resume after refresh or process restart.

Exit criteria:

- A local user can complete a full 15-minute session.
- Review pressure can reduce new material to zero.
- An incorrect item returns in a different question form after 3-5 tasks.

## Phase 3: Initial N5 Curriculum

Future detailed plan: `docs/superpowers/plans/2026-06-05-v2-phase-3-n5-curriculum.md`

Delivers three curated topics:

1. Greetings and self-introduction.
2. Numbers and time.
3. Family and daily life.

Each topic includes vocabulary, kanji, grammar, listening material, explanations, confusion links, and at least two question types per tracked knowledge item.

Exit criteria:

- Content validation tests reject missing answers, duplicate identifiers, and broken references.
- Every lesson forms a coherent teaching and practice sequence.
- Canonical answers do not depend on runtime AI generation.

## Phase 4: Route and Growth

Future detailed plan: `docs/superpowers/plans/2026-06-05-v2-phase-4-route-growth.md`

Delivers:

- Five-minute placement assessment and start-from-zero route.
- Topic route and five-dimensional mastery view.
- Statistics, daily goals, streaks, experience, levels, and milestone badges.
- Personal weekly challenges.

Exit criteria:

- Placement results change the recommended starting topic without granting unearned mastery.
- Route and statistics values match answer-event evidence.
- Daily and experience rewards remain idempotent.

## Sequencing Rule

Start a later phase only after the previous phase passes unit tests, MySQL integration checks, production build, and its browser acceptance flow. UI work in Phase 2 must consume Phase 1 services rather than duplicating learning logic in React components.

