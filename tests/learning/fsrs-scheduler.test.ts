import { describe, expect, it } from "vitest";
import type { StoredMemoryState } from "@/lib/learning/core-types";
import {
  createFsrsScheduler,
  createInitialMemoryState,
  estimateRetention,
  scheduleReview,
} from "@/lib/learning/fsrs-scheduler";

const fixedNow = new Date("2026-06-01T12:00:00.000Z");

const baseState: StoredMemoryState = {
  userId: "user-1",
  knowledgeItemId: "kana-a",
  dueAt: "2026-06-01T12:00:00.000Z",
  stability: 4.5,
  difficulty: 5.25,
  elapsedDays: 2,
  scheduledDays: 3,
  reps: 7,
  lapses: 1,
  learningState: "review",
  lastReviewAt: "2026-05-29T12:00:00.000Z",
  lastRating: "easy",
};

describe("FSRS scheduler adapter", () => {
  it("creates an initial stored memory state with safe defaults", () => {
    const initial = createInitialMemoryState("user-1", "kana-a", fixedNow);

    expect(initial).toEqual({
      userId: "user-1",
      knowledgeItemId: "kana-a",
      dueAt: fixedNow.toISOString(),
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      learningState: "new",
      lastReviewAt: null,
      lastRating: null,
    });
  });

  it("schedules a good answer for a new memory without losing stored fields", () => {
    const initial = createInitialMemoryState("user-1", "kana-a", fixedNow);
    const reviewed = scheduleReview(initial, "good", fixedNow);

    expect(Date.parse(reviewed.dueAt)).toBeGreaterThan(fixedNow.getTime());
    expect(reviewed.reps).toBe(1);
    expect(reviewed.lastRating).toBe("good");
    expect(reviewed.lastReviewAt).toBe(fixedNow.toISOString());
    expect(reviewed.userId).toBe(initial.userId);
    expect(reviewed.knowledgeItemId).toBe(initial.knowledgeItemId);
    expect(Object.keys(reviewed).sort()).toEqual(Object.keys(initial).sort());
  });

  it("increments lapses when a review card is rated again", () => {
    const reviewed = scheduleReview(baseState, "again", fixedNow);

    expect(reviewed.reps).toBe(baseState.reps + 1);
    expect(reviewed.lapses).toBe(baseState.lapses + 1);
    expect(reviewed.lastRating).toBe("again");
    expect(reviewed.lastReviewAt).toBe(fixedNow.toISOString());
  });

  it("converts stored memory through the library card shape without dropping scheduling fields", () => {
    let capturedCard: unknown;
    const scheduler = createFsrsScheduler({
      scheduler: {
        next(card) {
          capturedCard = card;
          return {
            card: {
              ...card,
              due: new Date("2026-06-04T12:00:00.000Z"),
              last_review: fixedNow,
              state: 2,
            },
            log: {},
          };
        },
        get_retrievability() {
          return 0.88;
        },
      },
    });

    const reviewed = scheduler.scheduleReview(baseState, "good", fixedNow);

    expect(capturedCard).toMatchObject({
      stability: baseState.stability,
      difficulty: baseState.difficulty,
      elapsed_days: baseState.elapsedDays,
      scheduled_days: baseState.scheduledDays,
      reps: baseState.reps,
      lapses: baseState.lapses,
    });
    expect(reviewed).toMatchObject({
      stability: baseState.stability,
      difficulty: baseState.difficulty,
      elapsedDays: baseState.elapsedDays,
      scheduledDays: baseState.scheduledDays,
      reps: baseState.reps,
      lapses: baseState.lapses,
    });
  });

  it("falls back to a one-day due date when the scheduler returns an invalid card", () => {
    const scheduler = createFsrsScheduler({
      scheduler: {
        next() {
          return {
            card: {
              due: new Date("not-a-date"),
              stability: Number.NaN,
              difficulty: 4,
              elapsed_days: 0,
              scheduled_days: 0,
              reps: 999,
              lapses: 999,
              state: 2,
              last_review: fixedNow,
            },
            log: {},
          };
        },
        get_retrievability() {
          return 0.5;
        },
      },
    });

    const reviewed = scheduler.scheduleReview(baseState, "again", fixedNow);

    expect(reviewed.dueAt).toBe("2026-06-02T12:00:00.000Z");
    expect(reviewed.reps).toBe(baseState.reps + 1);
    expect(reviewed.lapses).toBe(baseState.lapses + 1);
    expect(reviewed.lastRating).toBe("again");
    expect(reviewed.lastReviewAt).toBe(fixedNow.toISOString());
    expect(reviewed.learningState).toBe("relearning");
    expect(reviewed.userId).toBe(baseState.userId);
    expect(reviewed.knowledgeItemId).toBe(baseState.knowledgeItemId);
  });

  it("estimates retention as a bounded value and treats invalid dates conservatively", () => {
    const validRetention = estimateRetention(baseState, fixedNow);

    expect(validRetention).toBeGreaterThanOrEqual(0);
    expect(validRetention).toBeLessThanOrEqual(1);
    expect(estimateRetention({ ...baseState, lastReviewAt: "invalid-date" }, fixedNow)).toBe(0);
    expect(estimateRetention(baseState, new Date("invalid-date"))).toBe(0);
  });
});
