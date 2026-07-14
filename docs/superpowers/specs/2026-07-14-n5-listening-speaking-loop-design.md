# Nihongo Path N5 Listening and Speaking Loop Design

## Goal

Turn the three existing N5 speaking scenes into complete listening and speaking lessons. A learner should move through blind listening, intensive listening, shadowing, and retelling without deciding what to do next, then resume at the same stage and phrase after leaving the page.

The first release covers:

1. Self-introduction (`speaking-self-introduction`).
2. Time answer (`speaking-time-answer`).
3. Family and daily routine (`speaking-family-routine`).

The lessons are available from both today's session and the curriculum library. Both entry points share one persisted progress record per learner and knowledge item.

## Product Decisions

1. Use a dedicated route: `/listening/[knowledgeItemId]`.
2. Reuse the existing curated N5 pronunciation definitions and local audio files as the canonical lesson content.
3. Require a small observable learning action in each stage before the learner can complete it.
4. Let the learner advance stages manually after the requirement is met.
5. Keep microphone recording optional so permission or browser limitations never block course completion.
6. Preserve the existing `steady` and `needs_practice` self-assessment outcomes.
7. Do not add automatic speech recognition or pronunciation scoring in this release.

## Learning Flow

The stage order is fixed:

`blind_listen -> intensive_listen -> shadowing -> retell -> completed`

Completed stages can be reopened for review. Reopening an earlier stage does not move persisted progress backward or clear later-stage evidence.

### Blind Listening

The page shows the scene name and normal-speed audio player. It hides the Japanese sentence, kana reading, Chinese meaning, phrase list, and pronunciation notes.

Required action:

1. Play the normal-speed audio through to its `ended` event once.

After the action is persisted, the learner can select `Complete blind listening`.

### Intensive Listening

The page shows the complete Japanese sentence, kana reading, Chinese meaning, and ordered phrase list. Selecting a phrase shows its reading, meaning, pronunciation note, mora guidance, and phrase audio.

Required actions:

1. Play every phrase audio through to its `ended` event at least once.
2. Persist the selected phrase immediately so reloading restores the same phrase.

After all phrases have been heard, the learner can select `Complete intensive listening`.

### Shadowing

The page presents one phrase at a time with normal or slow reference audio, kana, mora guidance, rhythm notes, and common-error guidance. Existing recording and learner playback controls remain available.

Required actions:

1. The learner explicitly marks every phrase as shadowed.
2. The selected phrase is saved whenever it changes.

Recording is optional and is not stored on the server. After every phrase is marked, the learner can select `Complete shadowing`.

### Retelling

The page initially hides the complete Japanese sentence. It shows the Chinese meaning and a concise scene prompt. The learner may reveal the original sentence as a hint. Existing recording and playback remain optional.

Required action:

1. The learner selects `I completed the retelling`.

This completes the lesson round and opens the summary assessment.

### Summary Assessment

The summary offers two honest outcomes:

1. `This felt steady` submits `steady`.
2. `Practice again later` submits `needs_practice`.

Both outcomes complete the listening lesson round. `needs_practice` continues to use the existing delayed retry behavior when the lesson originated from today's session.

## Architecture

### Content

`lib/curriculum/pronunciation-coach.ts` remains the canonical content source. The listening lesson accepts only N5 definitions for the three knowledge item identifiers listed in this specification.

No audio is duplicated. The implementation reuses:

1. Normal-speed complete audio.
2. Slow complete audio.
3. Phrase audio.
4. Mora audio and metadata.

### Domain Module

Add a `ListeningLessonService` module behind a small interface. It owns:

1. Creating or loading progress.
2. Validating lesson identifiers and stage actions.
3. Recording completed audio or learner-confirmed actions.
4. Saving the current phrase.
5. Determining whether a stage can be completed.
6. Advancing stages without allowing progress to move backward.
7. Completing the lesson idempotently.

Pages and route handlers do not construct progress transitions or write listening progress SQL directly.

### Persistence

Add `listening_lesson_progress` with these fields:

1. `userId VARCHAR(191) NOT NULL`
2. `knowledgeItemId VARCHAR(191) NOT NULL`
3. `currentStage VARCHAR(32) NOT NULL`
4. `currentPhraseIndex INT NOT NULL DEFAULT 0`
5. `stageStateJson JSON NOT NULL`
6. `startedAt DATETIME(3) NOT NULL`
7. `updatedAt DATETIME(3) NOT NULL`
8. `completedAt DATETIME(3)`
9. Primary key: `(userId, knowledgeItemId)`

`stageStateJson` stores typed evidence for the current lesson round:

1. Whether blind listening completed playback.
2. Phrase identifiers heard during intensive listening.
3. Phrase identifiers marked during shadowing.
4. Whether the original sentence was revealed during retelling.
5. Whether retelling was confirmed.
6. Audio identifiers explicitly bypassed after a playback error.

The service validates decoded JSON and falls back to an empty state for malformed optional evidence. It never treats malformed evidence as satisfying a completion requirement.

### HTTP Interface

Add focused route handlers under `/api/listening/[knowledgeItemId]`:

1. `GET` returns the validated lesson definition and persisted progress.
2. `POST /action` records one typed action and returns updated progress.
3. `POST /complete-stage` validates requirements and advances one stage.
4. `POST /complete` records the final assessment idempotently.

Supported action types are limited to:

1. `audio_completed`
2. `audio_bypassed`
3. `phrase_selected`
4. `phrase_shadowed`
5. `original_revealed`
6. `retelling_completed`

`audio_completed` and `audio_bypassed` identify either the normal complete audio or one valid phrase identifier. Phrase actions carry one valid phrase identifier. The server accepts actions only for the persisted current stage; actions against completed or future stages do not mutate progress.

Unknown stages, phrase identifiers, action types, or non-N5 knowledge item identifiers return a client error without changing progress.

### UI Modules

Add focused UI modules rather than expanding the existing pronunciation coach into a workflow controller:

1. `ListeningLessonFlow`: loads progress, selects the current stage, and owns save/retry state.
2. `ListeningStageProgress`: stable four-stage progress control.
3. `BlindListeningStage`.
4. `IntensiveListeningStage`.
5. `ShadowingStage`.
6. `RetellingStage`.
7. `ListeningLessonSummary`.

The stage modules reuse `N5AudioPlayer`, `PhraseCoach`, `MoraCoach`, and `RecordingComparison` where their existing interfaces fit. Reuse must not expose answers during blind listening or create duplicate recording implementations.

## Entry Points

### Curriculum Library

Each of the three N5 speaking items receives a `Start listening lesson` or `Continue listening lesson` command. It links directly to the dedicated route and does not bind the round to a study session.

### Today's Session

A `speaking_self_rating` task with one of the three supported N5 identifiers presents a command to open its listening lesson instead of the generic speaking self-rating controls.

The link includes `sessionId` and `taskId` as return context. After the summary assessment:

1. The app submits the selected assessment through the existing session answer interface.
2. The existing idempotency key behavior prevents duplicate answer events.
3. The learner returns to `/today` and continues with the next queued task.

Direct library practice never submits or completes an unrelated session task.

## User Experience

The page follows the current calm study interface rather than Echo Loop's visual styling.

1. Show a stable four-stage progress control at the top.
2. Keep one primary training surface in the center.
3. Keep the main stage command in a stable bottom action area.
4. Use existing typography, colors, focus states, and icon library.
5. Keep mobile touch targets at least 44 pixels high.
6. Avoid nested cards and decorative animation.
7. Respect reduced-motion preferences.
8. Disable stage completion with a concise explanation until required actions are satisfied.

## Saving and Resume Behavior

1. Save the selected phrase immediately after selection.
2. Save completed audio and learner-confirmed actions immediately.
3. Do not advance the visible stage until the server confirms the transition.
4. Reloading restores the current stage, current phrase, and recorded stage evidence.
5. Returning from the library or today's session reads the same progress row.
6. A completed lesson opens at its summary and offers review access to completed stages.

## Error Handling

1. Invalid or unsupported knowledge item identifiers render a clear not-found state.
2. Audio failures show a local retry action.
3. After an actual audio error, the learner may explicitly bypass that failed audio requirement so a missing asset cannot permanently block the lesson. The bypass is persisted as fallback evidence and is never recorded during normal playback.
4. Microphone denial or unsupported recording preserves listening, shadowing confirmation, retelling, and assessment.
5. Failed progress writes leave the visible stage unchanged and provide retry without discarding the local selection.
6. Repeated stage completion and final completion calls return the existing completed state without duplicating transitions or answer events.
7. A stale client attempting an action for an already completed stage receives the current authoritative progress.

## Testing

### Domain Tests

1. Initial progress begins at blind listening.
2. Every stage rejects completion before its required evidence exists.
3. Every valid action updates only its intended evidence.
4. Stage completion advances exactly one stage.
5. Progress cannot move backward.
6. Reopening completed stages does not mutate persisted progress.
7. Duplicate actions and completion calls are idempotent.
8. Invalid lesson, phrase, stage, and action identifiers are rejected.
9. Malformed `stageStateJson` does not unlock a stage.

### Repository and API Tests

1. Migration shape and unique key behavior.
2. Create, load, and update mapping.
3. Immediate phrase-position persistence.
4. Both entry points load the same progress row.
5. Final session assessment creates one answer event.
6. `needs_practice` keeps existing delayed retry behavior.
7. Library completion does not mutate a study session.

### Component and Flow Tests

1. Blind listening does not reveal Japanese or Chinese content.
2. Intensive listening tracks every phrase.
3. Shadowing works without microphone access.
4. Retelling starts with the original hidden and records reveal usage.
5. Disabled actions explain the unmet requirement.
6. Saving errors retain the current stage and expose retry.
7. All three N5 scenes complete end to end.
8. Refresh restores stage and phrase position.

### Final Verification

1. Targeted Vitest tests pass during implementation.
2. TypeScript checking passes.
3. The full Vitest suite passes.
4. The production build passes.
5. Browser smoke checks cover desktop and mobile widths for all four stages.

## Acceptance Criteria

1. All three existing N5 speaking scenes expose the four-stage listening and speaking lesson.
2. Today's session and the curriculum library enter the same dedicated lesson page and share progress.
3. Each stage enforces the confirmed minimum learning action.
4. Stage, phrase, and evidence survive refresh and navigation.
5. Microphone access remains optional.
6. The final assessment updates existing learning evidence and delayed retry behavior correctly.
7. No automatic ASR or pronunciation score is claimed.
8. Existing kana, curriculum, review, and daily-session behavior remains usable.
9. Targeted tests, full tests, type checking, build, and responsive browser checks pass.

## Out of Scope

1. N4-N1 listening lesson conversion.
2. User-imported audio or subtitles.
3. Automatic speech recognition or pronunciation scoring.
4. New spaced-repetition intervals outside the existing FSRS and retry systems.
5. SQLite migration, PWA installation, authentication, synchronization, reminders, or backup tooling.
6. Replacing Next.js, MySQL, or the current visual design system.
