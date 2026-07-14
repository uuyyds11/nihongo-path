import { describe, expect, it } from "vitest";
import {
  completeLoopStage,
  nextLoopPhase,
  phasesForStage,
  retellingSupportForStage,
} from "@/lib/listening/loop-schedule";

describe("listening loop schedule", () => {
  it("按初学、当天、D1、D2、D4、D7、D14、D28 推进", () => {
    const completedAt = new Date("2026-07-14T08:00:00.000Z");

    expect(completeLoopStage("initial", completedAt)).toEqual({
      nextStage: "same_day",
      nextReviewAt: "2026-07-14T12:00:00.000Z",
    });
    expect(completeLoopStage("same_day", completedAt)).toEqual({
      nextStage: "day_1",
      nextReviewAt: "2026-07-15T04:00:00.000Z",
    });
    expect(completeLoopStage("day_1", completedAt).nextReviewAt).toBe(
      "2026-07-15T08:00:00.000Z",
    );
    expect(completeLoopStage("day_2", completedAt).nextReviewAt).toBe(
      "2026-07-16T08:00:00.000Z",
    );
    expect(completeLoopStage("day_4", completedAt).nextReviewAt).toBe(
      "2026-07-17T08:00:00.000Z",
    );
    expect(completeLoopStage("day_7", completedAt).nextReviewAt).toBe(
      "2026-07-21T08:00:00.000Z",
    );
    expect(completeLoopStage("day_14", completedAt).nextReviewAt).toBe(
      "2026-07-28T08:00:00.000Z",
    );
    expect(completeLoopStage("day_28", completedAt)).toEqual({
      nextStage: null,
      nextReviewAt: null,
    });
  });

  it("只在初学阶段安排逐句精听", () => {
    expect(phasesForStage("initial")).toEqual([
      "blind_listening",
      "intensive_listening",
      "shadowing",
      "retelling",
    ]);
    expect(phasesForStage("day_7")).toEqual([
      "blind_listening",
      "shadowing",
      "retelling",
    ]);
  });

  it("只允许沿当前阶段的相邻步骤前进", () => {
    expect(nextLoopPhase("initial", "blind_listening")).toBe(
      "intensive_listening",
    );
    expect(nextLoopPhase("initial", "retelling")).toBeNull();
    expect(nextLoopPhase("day_2", "blind_listening")).toBe("shadowing");
    expect(() => nextLoopPhase("day_2", "intensive_listening")).toThrow(
      "当前训练步骤不属于本阶段",
    );
  });

  it("随着复习阶段推进逐步减少复述支架", () => {
    expect(retellingSupportForStage("same_day")).toEqual({
      showKeywords: true,
      allowKeywordReveal: true,
      sampleAfterSubmit: false,
    });
    expect(retellingSupportForStage("day_4")).toEqual({
      showKeywords: false,
      allowKeywordReveal: true,
      sampleAfterSubmit: false,
    });
    expect(retellingSupportForStage("day_14")).toEqual({
      showKeywords: false,
      allowKeywordReveal: false,
      sampleAfterSubmit: true,
    });
  });
});
