# Nihongo Path V2 Design

**Date:** 2026-06-05  
**Status:** Approved in interactive design review  
**Product direction:** Daily adaptive Japanese learning with JLPT N5 as the first milestone

## 1. Purpose

Nihongo Path V2 turns the current kana-focused application into a daily Japanese learning system that users can meaningfully use for 15-20 minutes each day.

The product should answer three questions immediately:

1. What should I study today?
2. Why is this the right material for me?
3. Am I retaining what I learned over time?

JLPT N5 is the first structured milestone, but the experience is designed around sustainable daily learning rather than short-term exam cramming.

## 2. Product Principles

- **Action before analysis:** The homepage should lead directly into today's learning session.
- **Mastery, not completion:** Viewing a lesson does not mean the material is mastered.
- **Adaptive but understandable:** The system may adjust tasks, but the user should understand why an item was selected.
- **Small daily commitment:** A normal session should fit within the selected 10, 15, or 20 minute daily goal.
- **Reliable core content:** Standard lessons, answers, and explanations are curated data, not AI-generated at runtime.
- **Progressive complexity:** The main route stays simple; detailed mastery diagnostics remain available inside topics and statistics.
- **Full-stack continuity:** The application remains a Next.js and MySQL system without a separate Java or Go backend.

## 3. Scope

### 3.1 Included in V2

- A five-minute placement assessment with a "start from zero" alternative.
- A redesigned homepage with today's adaptive plan, an N5 route summary, and free-practice shortcuts.
- A segmented adaptive study session: warm-up review, new lesson, reinforcement, and summary.
- A topic-based N5 route with vocabulary, kanji, grammar, listening, and speaking mastery dimensions.
- FSRS-based spaced repetition.
- Layered answer explanations and delayed retry for mistakes.
- A free-practice library.
- Dedicated review and statistics views.
- Lightweight motivation: daily goal, streak, experience points, levels, milestone badges, and personal weekly challenges.
- An initial curated N5 course containing three complete topics.
- Migration of existing kana content and progress into the new learning model.
- A single local user, with all records still scoped by `userId`.
- An extension boundary for future AI explanations and extra practice generation.

### 3.2 Explicitly excluded

- Registration, login, cloud synchronization, and account recovery.
- Leaderboards, friend competition, social feeds, and virtual currency.
- Teacher, classroom, assignment, and course-authoring administration.
- Payments and subscriptions.
- Runtime AI generation of canonical lessons, correct answers, or mastery decisions.
- A complete N5 curriculum in the first V2 delivery.
- Separate Java, Go, or microservice backends.

## 4. Information Architecture

V2 has five primary destinations.

### 4.1 Home

The homepage uses the approved "today plan plus route summary" layout.

It contains:

- Today's time target and estimated session duration.
- The ordered session tasks: due reviews, new material, weak-item reinforcement, and listening or speaking practice.
- One primary "Continue learning" action.
- Current N5 topic and overall route percentage.
- The next topic milestone.
- Free-practice shortcuts for kana, vocabulary, kanji, grammar, listening, and speaking.
- Compact motivation signals: streak, weekly progress, and retention estimate.

The homepage is not a generic dashboard. Its primary function is to start the next meaningful learning action.

### 4.2 Learning Route

The route is organized into real-life N5 themes rather than a flat list of content types.

Initial themes:

1. Kana foundation
2. Greetings and self-introduction
3. Numbers and time
4. Family and daily life
5. Places and movement

Only the first four are required for the initial V2 release: kana foundation plus the three complete N5 topics.

Each topic presents:

- Overall topic mastery.
- Vocabulary mastery.
- Kanji mastery.
- Grammar mastery.
- Listening mastery.
- Speaking mastery.
- Lesson sequence and locked/unlocked state.
- Weak skills and recommended next action.

### 4.3 Free Practice

Users can practice outside the scheduled route without changing the canonical course order.

Practice categories:

- Kana recognition, listening, pair conversion, and pronunciation.
- Vocabulary meaning, reading, spelling, and listening.
- Kanji meaning, readings, vocabulary usage, and component recognition.
- Grammar selection, sentence completion, sentence ordering, and error correction.
- Listening comprehension.
- Speaking and shadowing with recording playback and self-rating.

Free-practice answers still update memory and mistake records, but should have less influence on route completion than scheduled delayed reviews.

### 4.4 Review

The review view combines:

- FSRS items due now.
- Active mistakes.
- Known confusion pairs.
- Pronunciation items marked as needing practice.
- Items with falling retention probability.

The page should explain why each group is present. Users may start all due reviews or focus on a category.

### 4.5 Statistics

Statistics should support reflection without becoming the primary workflow.

It includes:

- Daily study minutes.
- Current and longest streak.
- Weekly goal completion.
- Items introduced and mastered.
- Estimated retention rate.
- Accuracy trend by skill.
- Mastery distribution by N5 topic.
- Future seven-day review workload.
- Most frequent confusion pairs and weak skills.
- Earned milestone badges.

## 5. Onboarding and Placement

### 5.1 Welcome

The user selects a daily target of 10, 15, or 20 minutes. The default recommendation is 15 minutes.

### 5.2 Starting point

The user chooses one of two paths:

- **Placement assessment:** approximately five minutes.
- **Start from zero:** begins at kana foundation.

### 5.3 Placement assessment behavior

The assessment samples skills in increasing difficulty:

- Basic hiragana and katakana recognition.
- Kana listening and pair conversion.
- Introductory N5 vocabulary.
- Basic kanji readings and meanings.
- Foundational grammar recognition.

The assessment is adaptive: consecutive failures stop harder questions in the same branch. It does not mark sampled items as mastered. It assigns an initial route position and conservative memory states that must still be confirmed through normal delayed review.

The result screen explains:

- Recommended starting topic.
- Skills that were skipped.
- Skills that remain scheduled for confirmation.
- A control to start from an earlier topic.

## 6. Daily Adaptive Session

The approved session structure is segmented and adaptive.

### 6.1 Warm-up review

- Prioritizes overdue FSRS items.
- Includes recent mistakes that are ready for retry.
- Normally takes 3-5 minutes.
- Reduces or removes new material when review pressure is high.

### 6.2 New lesson

- Introduces a small coherent set of knowledge items from one topic.
- Uses an example-first explanation before abstract rules.
- A normal 15-minute session introduces approximately five vocabulary items and at most one new grammar pattern, with kanji and listening integrated where relevant.
- New content volume is reduced when the user has low recent accuracy or excessive due reviews.

### 6.3 Reinforcement

- Uses multiple question types for the new knowledge.
- Mixes recent mistakes and confusion pairs into the sequence.
- Does not repeat the identical prompt immediately after an error.
- Places a transformed retry approximately 3-5 questions later.

### 6.4 Summary

The session summary shows:

- Tasks completed.
- Items introduced.
- Items whose mastery level changed.
- Weak items added to future review.
- Experience points earned.
- Streak and daily-goal state.
- The next likely route milestone.

### 6.5 Adaptation rules

The planner uses:

- Selected time target.
- Due review count and estimated review duration.
- Recent accuracy.
- Active mistakes and confusion pairs.
- Current topic and lesson prerequisites.
- Skill balance across vocabulary, kanji, grammar, listening, and speaking.

The planner always schedules due reviews before optional new content. If the estimated due-review workload consumes the time budget, the session becomes review-only.

## 7. Answer Feedback

The approved model is layered explanation plus delayed retry.

### 7.1 Correct answer

- Show a compact confirmation.
- Highlight the relevant reading, meaning, or grammar structure.
- Avoid interrupting the flow with a full explanation unless the answer was slow or hint-assisted.

### 7.2 Incorrect answer

Immediately show:

- The correct answer.
- A concise explanation of the likely misunderstanding.
- A clear indication that the item will return later in the session.

Offer expandable detail containing:

- Full explanation.
- Example sentence and translation.
- Comparison with the selected distractor.
- Relevant grammar or reading rule.
- Audio replay when available.

### 7.3 Repeated error

After repeated errors in the same session:

- Automatically expand the complete explanation.
- Reduce new-content volume.
- Insert a simpler scaffolded question.
- Record or strengthen a confusion link.
- Schedule an earlier FSRS review.

### 7.4 User uncertainty

Users may mark an answer as "I guessed" or "I do not understand." Such responses are treated as unsuccessful recall even when the selected answer is correct.

## 8. Curriculum and Knowledge Model

The hierarchy is:

`Course -> Topic -> Lesson -> Knowledge item -> Question template`

### 8.1 Course

Represents a milestone such as JLPT N5.

### 8.2 Topic

A coherent real-life domain such as self-introduction or numbers and time. Topics define prerequisites and mastery weights.

### 8.3 Lesson

A focused 3-8 minute teaching unit. A lesson introduces a small set of related knowledge items and examples.

### 8.4 Knowledge item

The smallest independently tracked unit. Types include:

- Kana
- Vocabulary
- Kanji
- Grammar pattern
- Listening expression
- Speaking prompt

Each item has stable content, difficulty, prerequisite relationships, and one or more skill dimensions.

### 8.5 Question template

Templates generate stable questions from curated content. Supported initial types:

- Multiple-choice recognition.
- Typed recall.
- Kana or vocabulary spelling.
- Sentence ordering.
- Grammar gap fill.
- Kanji reading and meaning.
- Audio-to-meaning or audio-to-text.
- Kana pair conversion.
- Speaking prompt with recording playback and self-rating.

Each knowledge item should have at least two question types before it can reach high mastery. A question may assess multiple knowledge items, but one item is designated primary for scheduling.

## 9. Memory and FSRS

FSRS scheduling is maintained per user and knowledge item.

The memory state stores at least:

- Stability.
- Difficulty.
- Last review timestamp.
- Next review timestamp.
- Review count.
- Lapse count.
- Current state: new, learning, review, or relearning.
- Last rating.

Answer evidence includes:

- Correctness.
- Response time.
- Hint usage.
- User uncertainty.
- Question difficulty and type.
- Whether the answer occurred during immediate reinforcement or delayed review.

The user's effective rating is mapped to FSRS ratings: again, hard, good, or easy. The interface may ask for explicit ratings during dedicated review, while normal lesson questions derive a conservative rating from answer evidence.

If FSRS calculation fails, the answer event is still persisted and the item receives a conservative fixed fallback interval. No answer should be lost because scheduling failed.

## 10. Mastery Model

Each knowledge item progresses through:

1. Not started
2. Learning
3. Familiar
4. Proficient
5. Mastered

Mastery is derived from evidence, not directly set by lesson completion.

### 10.1 Evidence requirements

- **Learning:** the item has been introduced or attempted.
- **Familiar:** recent short-term performance is stable.
- **Proficient:** performance is stable across multiple question types and at least one delayed review.
- **Mastered:** performance remains stable across multiple spaced reviews with acceptable retention probability.

### 10.2 Topic mastery

Topic mastery is a weighted composition of:

- Vocabulary
- Kanji
- Grammar
- Listening
- Speaking

Weights are topic-specific. Missing speaking evidence should not be silently counted as success. The UI must show the individual dimensions alongside the aggregate score.

## 11. Motivation Model

V2 uses lightweight personal motivation.

### 11.1 Daily goal

The goal is fulfilled by completing the scheduled session or the equivalent verified study effort, not by opening the application.

### 11.2 Streak

The streak advances once per local calendar day when the daily goal is completed. Repeated API submissions must not increment it twice.

### 11.3 Experience points

Experience rewards meaningful learning actions. Points are granted once per answer or completed task and stored through idempotent event identifiers. Incorrect attempts may earn small participation credit, but correct delayed recall earns more than immediate repetition.

### 11.4 Levels and badges

Levels provide a long-term progress signal without unlocking essential curriculum. Badges mark meaningful milestones such as completing kana, finishing the first N5 topic, maintaining a streak, or reaching stable retention.

### 11.5 Weekly challenge

Challenges are personal, such as completing five sessions or mastering twenty vocabulary items. There is no competitive leaderboard in V2.

## 12. Data Architecture

The existing Next.js and MySQL architecture remains in place.

### 12.1 Core content tables

- `courses`
- `topics`
- `lessons`
- `knowledge_items`
- `lesson_knowledge_items`
- `examples`
- `question_templates`
- `question_options`
- `explanations`
- `confusion_links`

### 12.2 Learning-state tables

- `memory_states`
- `mastery_states`
- `mistake_records`
- `placement_attempts`
- `placement_answers`

### 12.3 Session and event tables

- `study_sessions`
- `session_tasks`
- `answer_events`
- `daily_goals`
- `experience_events`
- `user_achievements`

### 12.4 Data rules

- Every user-owned record contains `userId`.
- Answer events are append-only and have a client-generated idempotency key.
- Derived memory and mastery states may be rebuilt from answer events.
- Course content and user learning state are stored separately.
- Content identifiers are stable across course revisions.
- Existing kana content becomes knowledge items in the kana-foundation topic.
- Existing kana progress maps to conservative initial memory and mastery states rather than being discarded.

## 13. Application Boundaries

### 13.1 React pages and components

Responsible for rendering, interaction, accessibility, and client-side session state. They do not contain FSRS or mastery algorithms.

### 13.2 Next.js route handlers and server actions

Responsible for input validation, authorization boundaries for the local user, idempotency, transactions, and stable API responses.

### 13.3 Domain modules

Separate modules should own:

- Daily session planning.
- FSRS scheduling.
- Mastery calculation.
- Question generation from templates.
- Answer evaluation.
- Feedback and confusion diagnosis.
- Motivation and streak updates.

These modules consume plain data and remain independently testable.

### 13.4 Repositories

Database access should be grouped into focused repository modules rather than embedded SQL in pages or learning algorithms.

## 14. API Flows

### 14.1 Create or resume daily session

The client requests today's session. The server:

1. Returns an existing incomplete session when one exists.
2. Loads the daily goal, due reviews, mistakes, current topic, and prerequisites.
3. Builds tasks within the time budget.
4. Persists the session and ordered tasks.
5. Returns the first task and progress summary.

### 14.2 Submit answer

The server processes an answer in one transaction:

1. Validate the session, task, question, and idempotency key.
2. Evaluate the answer.
3. Append the answer event.
4. Update the memory state.
5. Update mastery evidence.
6. Update mistakes and confusion links.
7. Award idempotent experience.
8. Adjust the remaining session tasks when necessary.
9. Return feedback and the next task.

### 14.3 Complete session

The server:

1. Marks the session complete once.
2. Updates daily-goal and streak state.
3. Calculates the session summary.
4. Returns mastery changes, weak items, rewards, and the next milestone.

## 15. Error Handling and Degradation

- MySQL failures return a clear retry state rather than rendering empty progress.
- Duplicate answer submissions return the previously computed result.
- Interrupted sessions resume from persisted task state.
- Audio failure exposes text and replay alternatives without blocking the session.
- Browser speech recognition is never the sole correctness signal in V2.
- Speaking practice supports recording playback and self-rating when automated recognition is unavailable.
- Missing optional content is skipped and logged without corrupting the route.
- A failure in FSRS or mastery derivation does not discard the answer event.
- Placement assessment interruption resumes safely or allows a clean restart.

## 16. Testing Strategy

### 16.1 Unit tests

- Daily planner time-budget and priority rules.
- FSRS rating and fallback scheduling.
- Mastery transitions and topic aggregation.
- Answer evaluation for every question type.
- Delayed retry placement.
- Confusion diagnosis.
- Experience, daily-goal, and streak idempotency.

### 16.2 Database integration tests

- Schema migration and seed behavior.
- Transactional answer submission.
- Duplicate idempotency keys.
- Concurrent updates to one memory state.
- Existing kana progress migration and rollback.
- Session resume across process restarts.

### 16.3 API contract tests

- Create and resume session.
- Submit correct, incorrect, hinted, and uncertain answers.
- Complete a session exactly once.
- Placement assessment branching.
- Review and statistics responses.
- MySQL failure responses.

### 16.4 Browser tests

- Complete onboarding through placement.
- Start from zero.
- Complete a normal daily session.
- Make a mistake, view the explanation, and receive a delayed retry.
- Resume an interrupted session.
- Navigate the N5 topic route and mastery dimensions.
- Start focused free practice.
- Verify responsive layouts and keyboard accessibility.

## 17. Delivery Phases

### Phase 1: Learning core

Deliver the content model, question model, FSRS state, mastery calculation, answer events, repository boundaries, and kana migration.

Acceptance criteria:

- Existing kana content and progress remain usable.
- Answer processing is deterministic and idempotent.
- Review dates and mastery transitions are covered by tests.

### Phase 2: Daily loop

Deliver the redesigned homepage, adaptive task package, study session, layered feedback, delayed retry, and session summary.

Acceptance criteria:

- A user can complete a 15-minute session end to end.
- Refreshing or restarting does not lose session progress.
- Incorrect items return later in a transformed question.

### Phase 3: Initial N5 curriculum

Deliver three complete topics:

- Greetings and self-introduction.
- Numbers and time.
- Family and daily life.

Acceptance criteria:

- Each tracked knowledge item has at least two question types.
- Canonical answers and explanations are curated and reviewed.
- Each topic forms a coherent independent learning sequence.

### Phase 4: Route and growth

Deliver placement assessment, the topic route, five-dimensional mastery, statistics, daily goals, streaks, experience, and badges.

Acceptance criteria:

- Placement changes the recommended starting point.
- Route and mastery displays match recorded evidence.
- Motivation data updates once per qualifying event and persists across days.

## 18. Future Extension Boundaries

### 18.1 Accounts

The local `userId` can later be replaced by authenticated users because all learning records are already user-scoped.

### 18.2 AI assistance

Future AI features may:

- Expand a curated explanation.
- Generate optional extra practice from validated knowledge items.
- Provide conversation role-play.
- Suggest a personalized study explanation.

AI output must not overwrite canonical content, determine correctness without validation, or directly set mastery.

### 18.3 Additional JLPT levels

N4-N1 reuse the same course, topic, lesson, knowledge, question, memory, and mastery models.

## 19. Completion Definition

V2 is successful when a local user can:

1. Choose a daily goal and establish an appropriate starting point.
2. Open the app each day and receive a coherent 15-20 minute plan.
3. Learn and review kana plus the first three N5 themes through varied question types.
4. Receive useful explanations and targeted retries after mistakes.
5. See retention-based progress across vocabulary, kanji, grammar, listening, and speaking.
6. Resume interrupted work without data loss.
7. Build a streak and reach milestones without competitive or distracting game systems.

