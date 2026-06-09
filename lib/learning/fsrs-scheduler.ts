import { createEmptyCard, fsrs, Rating, State } from "ts-fsrs";
import type { Card } from "ts-fsrs";
import type {
  MemoryLearningState,
  ReviewRating,
  StoredMemoryState,
} from "@/lib/learning/core-types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

type SchedulerPort = {
  next(card: object, now: Date, rating: number): unknown;
  get_retrievability(card: object, now?: Date, format?: boolean): unknown;
};

type FsrsSchedulerOptions = {
  scheduler?: SchedulerPort;
};

type FsrsSchedulerAdapter = {
  createInitialMemoryState(
    userId: string,
    knowledgeItemId: string,
    now: Date,
  ): StoredMemoryState;
  scheduleReview(
    currentState: StoredMemoryState,
    rating: ReviewRating,
    now: Date,
  ): StoredMemoryState;
  estimateRetention(state: StoredMemoryState, now: Date): number;
};

const ratingToFsrs: Record<ReviewRating, Rating> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const stateToFsrs: Record<MemoryLearningState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

const fsrsToState: Record<State, MemoryLearningState> = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "relearning",
};

export function createInitialMemoryState(
  userId: string,
  knowledgeItemId: string,
  now: Date,
): StoredMemoryState {
  assertValidDate(now);

  const card = createEmptyCard(now);

  return {
    userId,
    knowledgeItemId,
    dueAt: toIso(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    learningState: "new",
    lastReviewAt: null,
    lastRating: null,
  };
}

export function createFsrsScheduler(
  options: FsrsSchedulerOptions = {},
): FsrsSchedulerAdapter {
  const scheduler = options.scheduler ?? fsrs();

  return {
    createInitialMemoryState,
    scheduleReview(currentState, rating, now) {
      return scheduleReviewWithScheduler(scheduler, currentState, rating, now);
    },
    estimateRetention(state, now) {
      return estimateRetentionWithScheduler(scheduler, state, now);
    },
  };
}

const defaultScheduler = createFsrsScheduler();

export function scheduleReview(
  currentState: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState {
  return defaultScheduler.scheduleReview(currentState, rating, now);
}

export function estimateRetention(state: StoredMemoryState, now: Date): number {
  return defaultScheduler.estimateRetention(state, now);
}

function scheduleReviewWithScheduler(
  scheduler: SchedulerPort,
  currentState: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState {
  try {
    assertValidDate(now);

    const card = storedStateToCard(currentState);
    const result = scheduler.next(card, now, ratingToFsrs[rating]);
    const reviewedCard = extractScheduledCard(result);

    assertValidScheduledCard(reviewedCard, now);

    return cardToStoredState(
      currentState.userId,
      currentState.knowledgeItemId,
      reviewedCard,
      rating,
    );
  } catch {
    return fallbackReview(currentState, rating, now);
  }
}

function estimateRetentionWithScheduler(
  scheduler: SchedulerPort,
  state: StoredMemoryState,
  now: Date,
): number {
  try {
    assertValidDate(now);
    const card = storedStateToCard(state);
    const retention = scheduler.get_retrievability(card, now, false);

    if (typeof retention !== "number" || !Number.isFinite(retention)) {
      return 0;
    }

    return clampRetention(retention);
  } catch {
    return 0;
  }
}

function storedStateToCard(state: StoredMemoryState): Card {
  const due = parseIsoDate(state.dueAt);
  const lastReview = state.lastReviewAt === null ? undefined : parseIsoDate(state.lastReviewAt);

  return {
    due,
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsedDays,
    scheduled_days: state.scheduledDays,
    reps: state.reps,
    lapses: state.lapses,
    learning_steps: 0,
    state: stateToFsrs[state.learningState],
    last_review: lastReview,
  };
}

function cardToStoredState(
  userId: string,
  knowledgeItemId: string,
  card: Card,
  rating: ReviewRating,
): StoredMemoryState {
  return {
    userId,
    knowledgeItemId,
    dueAt: toIso(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    learningState: fsrsToState[card.state],
    lastReviewAt: card.last_review ? toIso(card.last_review) : null,
    lastRating: rating,
  };
}

function extractScheduledCard(result: unknown): Card {
  if (!isRecord(result) || !("card" in result) || !isRecord(result.card)) {
    throw new Error("Invalid FSRS scheduler result");
  }

  return result.card as unknown as Card;
}

function assertValidScheduledCard(card: Card, now: Date): void {
  assertValidDate(card.due);

  if (card.due.getTime() <= now.getTime()) {
    throw new Error("FSRS scheduler returned a non-future due date");
  }

  if (card.last_review !== undefined) {
    assertValidDate(card.last_review);
  }

  if (!isFiniteNumber(card.stability) || !isFiniteNumber(card.difficulty)) {
    throw new Error("FSRS scheduler returned invalid memory values");
  }

  if (
    !isNonNegativeInteger(card.elapsed_days) ||
    !isNonNegativeInteger(card.scheduled_days) ||
    !isNonNegativeInteger(card.reps) ||
    !isNonNegativeInteger(card.lapses)
  ) {
    throw new Error("FSRS scheduler returned invalid counters");
  }

  if (!(card.state in fsrsToState)) {
    throw new Error("FSRS scheduler returned an invalid learning state");
  }
}

function fallbackReview(
  currentState: StoredMemoryState,
  rating: ReviewRating,
  now: Date,
): StoredMemoryState {
  const fallbackNow = isValidDate(now) ? now : new Date();
  const previousReviewDate = safeParseIsoDate(currentState.lastReviewAt);

  return {
    ...currentState,
    dueAt: new Date(fallbackNow.getTime() + ONE_DAY_MS).toISOString(),
    elapsedDays: previousReviewDate ? daysBetween(previousReviewDate, fallbackNow) : 0,
    scheduledDays: 1,
    reps: currentState.reps + 1,
    lapses: currentState.lapses + (rating === "again" ? 1 : 0),
    learningState: fallbackLearningState(currentState.learningState, rating),
    lastReviewAt: fallbackNow.toISOString(),
    lastRating: rating,
  };
}

function fallbackLearningState(
  currentState: MemoryLearningState,
  rating: ReviewRating,
): MemoryLearningState {
  if (rating === "again") {
    return currentState === "review" ? "relearning" : "learning";
  }

  if (currentState === "new") {
    return rating === "easy" ? "review" : "learning";
  }

  if (currentState === "relearning") {
    return rating === "easy" || rating === "good" ? "review" : "relearning";
  }

  return currentState === "review" ? "review" : "learning";
}

function parseIsoDate(value: string): Date {
  const date = new Date(value);
  assertValidDate(date);
  return date;
}

function safeParseIsoDate(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const date = new Date(value);
  return isValidDate(date) ? date : null;
}

function assertValidDate(date: Date): void {
  if (!isValidDate(date)) {
    throw new Error("Invalid date");
  }
}

function isValidDate(date: Date): boolean {
  return date instanceof Date && Number.isFinite(date.getTime());
}

function toIso(date: Date): string {
  assertValidDate(date);
  return date.toISOString();
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && Number.isFinite(value) && value >= 0;
}

function isRecord(value: unknown): value is Record<string | number | symbol, unknown> {
  return typeof value === "object" && value !== null;
}

function daysBetween(start: Date, end: Date): number {
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / ONE_DAY_MS));
}

function clampRetention(value: number): number {
  return Math.min(1, Math.max(0, value));
}
