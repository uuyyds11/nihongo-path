# Nihongo Path V2 Phase 4A Evidence-backed Route Progress Design

## Goal

Replace the dashboard's placeholder route and streak values with progress derived from persisted learning evidence. The learner should see what is complete, what is current, and what comes next without receiving credit that has not been earned.

## Scope

This first Phase 4 slice delivers:

1. Evidence-backed progress for kana and the three active N5 topics.
2. A current-route marker and a next-action link.
3. A real study streak based on completed study sessions.
4. A due-review count from current memory states.
5. Dashboard presentation for locked, current, in-progress, and completed route stages.

Placement assessment, experience points, levels, badges, and weekly challenges remain separate Phase 4 slices.

## Progress Rules

### Topic progress

For each active N5 topic:

1. The denominator is the count of distinct active knowledge items in active lesson units.
2. An item is started when a mastery row exists.
3. An item is complete only when its mastery level is `proficient` or `mastered`.
4. The displayed percentage is `completedItemCount / itemCount`, rounded to the nearest integer.
5. A topic is complete only when every tracked item is complete and the topic is non-empty.

### Kana progress

Kana keeps its existing legacy evidence source for this slice. Recognition records with `status = mastered` count as completed kana.

### Route state

1. Kana is current until its existing foundation completion rules pass.
2. After kana, the earliest incomplete N5 topic is current.
3. Earlier completed stages are `completed`.
4. A stage with some evidence but not complete is `in_progress`.
5. Later stages are `locked`.
6. N4 through N1 remain locked previews and never display invented percentages.

### Study streak

The streak counts consecutive local calendar dates ending today or yesterday that contain a completed `study_sessions` row. Multiple completed sessions on one date count once. With no completed sessions, the streak is zero.

### Due reviews

The dashboard due count is the number of distinct `memory_states` rows for the local user whose `dueAt` is at or before the current time.

## Architecture

Add a focused route-progress domain module for deterministic calculations. Add repository queries that return compact aggregates for topic progress and completed study dates. `getDashboardData` combines those aggregates with the existing kana evidence and returns a dashboard-specific route model.

The React route map remains presentational. It receives labels, counts, state, and hrefs but performs no learning calculations.

## Error Handling

1. Empty topics show zero progress and cannot become complete.
2. Duplicate lesson-item joins are removed with `COUNT(DISTINCT ...)`.
3. Missing mastery rows count as not started.
4. Invalid or duplicated completed-session dates are normalized before streak calculation.
5. Database failures continue to fail the server render visibly instead of silently substituting fake progress.

## Testing

Tests cover:

1. Topic aggregate row mapping.
2. Distinct item and completed-item SQL semantics.
3. Streak calculation for today, yesterday, gaps, and duplicate dates.
4. Route-state selection for kana, partial N5 progress, and completed topics.
5. Dashboard components rendering evidence-backed states and progress.
6. MySQL verification for route aggregates.
7. Production build and browser acceptance on `/`.

## Acceptance Criteria

1. No dashboard statistic is hard-coded.
2. Route percentages match persisted mastery evidence.
3. The current stage is the earliest eligible incomplete stage.
4. N4-N1 remain clearly locked.
5. Streak and due-review values match MySQL.
6. Existing daily learning, kana, review, and library flows continue to work.

