# Nihongo Path V2 Phase 2 Daily Loop Design

## Goal

Phase 2 turns the Phase 1 learning core into a usable daily study loop. A local learner should be able to open the app, start or resume today's session, complete a focused 10, 15, or 20 minute learning flow, receive answer feedback, see mistakes return later in a transformed form, and finish with a concise summary.

Phase 2 must not introduce the full N5 curriculum, placement assessment, route growth, achievements, badges, or weekly challenges. Those remain later phases.

## Scope

Phase 2 includes:

1. Redesigned home entry into today's learning.
2. Daily goal selection with 10, 15, and 20 minute budgets.
3. Persisted study sessions and ordered session tasks.
4. Create-or-resume behavior for today's incomplete session.
5. Adaptive planning that schedules due review before optional new content.
6. Warm-up, lesson, reinforcement, delayed retry, and summary segments.
7. Layered answer feedback for correct and incorrect answers.
8. A delayed transformed retry inserted 3-5 tasks after an incorrect answer.
9. Browser and database verification for a complete 15 minute local session.

Phase 2 excludes:

1. New curated N5 topic content beyond the existing kana-backed learning records.
2. Placement assessment.
3. Experience points, achievements, streak rewards, and weekly challenges.
4. Multi-user authentication.
5. AI-generated questions or explanations.

## User Experience

The home page should make today's learning the primary action. It should show the current daily goal, whether a session is ready or in progress, a compact progress summary, and a clear command to start or resume.

The `/today` page becomes the daily session surface. It should show:

1. The current segment: warm-up, lesson, reinforcement, retry, or summary.
2. The active task and question.
3. Session progress by task count and estimated minutes.
4. A compact explanation after each answer.
5. A summary once all tasks are complete.

Correct answers should keep the learner moving. They show a compact confirmation and the relevant reading, meaning, or pairing.

Incorrect answers should show the correct answer, a short explanation, and a clear note that the item will return later. The retry should not repeat the identical prompt immediately. It should return after 3-5 tasks using another available question type when possible.

Refreshing `/today` or restarting the app should resume the incomplete session from stored task state.

## Data Model

Add Phase 2 tables through a versioned MySQL migration:

### `daily_goals`

Stores the local user's selected daily budget.

Fields:

1. `userId`
2. `targetMinutes`
3. `updatedAt`

For Phase 2, valid targets are 10, 15, and 20 minutes. Default is 15.

### `study_sessions`

Stores one daily session per user and date.

Fields:

1. `id`
2. `userId`
3. `date`
4. `status`: `active`, `completed`, or `abandoned`
5. `targetMinutes`
6. `startedAt`
7. `completedAt`
8. `summaryJson`

Only one active or completed session should exist per user and date.

### `session_tasks`

Stores ordered tasks for a session.

Fields:

1. `id`
2. `sessionId`
3. `userId`
4. `orderIndex`
5. `segment`: `warmup`, `lesson`, `reinforcement`, `retry`, or `summary`
6. `status`: `pending`, `active`, `completed`, or `skipped`
7. `knowledgeItemId`
8. `questionTemplateId`
9. `questionType`
10. `promptJson`
11. `answerJson`
12. `sourceTaskId`
13. `availableAtOrder`
14. `resultJson`
15. `completedAt`

`sourceTaskId` and `availableAtOrder` support delayed retry scheduling.

## Planning Rules

The daily planner consumes Phase 1 records and content. It should not duplicate FSRS or mastery logic in React components.

Planning order:

1. Load today's incomplete session. If found, return it without rebuilding tasks.
2. Load daily goal.
3. Load due memory states and active weak kana records.
4. Build warm-up tasks from due or weak items.
5. Add lesson tasks from active kana knowledge items with low or missing mastery.
6. Add reinforcement tasks using alternative question types for the same focus items.
7. Keep the total estimated time within the chosen budget.

Budget behavior:

1. 10 minutes: mostly review plus a small amount of new or reinforcement work.
2. 15 minutes: balanced review, lesson, and reinforcement.
3. 20 minutes: review plus more reinforcement breadth.

If due review pressure consumes the budget, the session becomes review-only.

## Answer Flow

Submitting an answer inside a session must:

1. Validate the session, task, and idempotency key.
2. Evaluate the submitted answer against the task answer payload.
3. Call the Phase 1 `submitAnswer()` service.
4. Mark the task complete exactly once.
5. Store the feedback result on the task.
6. If incorrect, insert a delayed retry 3-5 tasks later using a different question type when available.
7. Return feedback and the next pending task.

Duplicate submissions with the same idempotency key must return the previous answer result without duplicating task completion or retry insertion.

## Feedback Model

Feedback is deterministic and content-backed.

Correct feedback includes:

1. `kind: "correct"`
2. The accepted answer.
3. A short confirmation.

Incorrect feedback includes:

1. `kind: "incorrect"`
2. The submitted answer.
3. The accepted answer.
4. A concise explanation.
5. `willRetry: true` when a retry task is inserted.

For kana content, explanations can be generated from the existing prompt, answer, kana item fields, and question type.

## Completion Summary

Completing a session marks it complete once and returns:

1. Total tasks completed.
2. Correct and incorrect counts.
3. Items practiced.
4. Items still weak.
5. Whether retry tasks were completed.
6. The next suggested action.

Phase 2 does not award experience points or streak badges. The summary may reserve display space for later growth metrics, but values should not be invented.

## API Surface

Add route handlers:

1. `GET /api/session/today`: create or resume today's session.
2. `POST /api/session/goal`: update daily goal target minutes.
3. `POST /api/session/answer`: submit an answer for the active task.
4. `POST /api/session/complete`: complete the session and return summary.

All routes use `local-user` for Phase 2.

## UI Components

Add focused components:

1. `DailyGoalControl`
2. `SessionShell`
3. `SessionProgress`
4. `SessionQuestionCard`
5. `AnswerFeedback`
6. `SessionSummary`

The `/today` page should fetch or create the session on load and render the active task. Client components may manage transient input state, but persisted task state comes from the server.

## Error Handling

1. MySQL errors show a retry state instead of a blank session.
2. Missing question templates skip the affected task and continue when possible.
3. Duplicate idempotency keys return the previous result.
4. If retry insertion fails, the original answer event and task completion should not be silently corrupted.
5. If a session is already completed, answer submission returns a completed-session response.

## Testing

Unit tests should cover:

1. Daily goal validation.
2. Planner budgets and review-first behavior.
3. Create-or-resume semantics.
4. Answer submission idempotency.
5. Delayed retry insertion after incorrect answers.
6. Session completion summary.

Integration or smoke checks should cover:

1. Creating a 15 minute session.
2. Refreshing or restarting and resuming the same session.
3. Submitting a correct answer.
4. Submitting an incorrect answer and seeing a delayed transformed retry.
5. Completing the session.
6. Production build.

## Acceptance Criteria

Phase 2 is complete when:

1. A local user can complete a 15 minute daily session end to end.
2. An incomplete session resumes after page refresh and server restart.
3. Review pressure can produce a review-only session.
4. An incorrect item returns later in a different question form when another form exists.
5. Existing kana practice pages still work.
6. All unit tests, TypeScript, MySQL verification, production build, and browser smoke checks pass.
