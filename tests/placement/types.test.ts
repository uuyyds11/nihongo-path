import { describe, expect, it } from "vitest";
import {
  isLearningLevel,
  isPlacementSkill,
  type LearningLevel,
} from "@/lib/placement/types";

describe("placement types", () => {
  it("accepts supported learning levels only", () => {
    const valid: LearningLevel[] = ["kana", "n5", "n4", "n3", "n2", "n1"];

    expect(valid.every(isLearningLevel)).toBe(true);
    expect(isLearningLevel("n0")).toBe(false);
  });

  it("accepts the five placement skills only", () => {
    expect(
      ["kana", "vocabulary", "kanji", "grammar", "reading"].every(
        isPlacementSkill,
      ),
    ).toBe(true);
    expect(isPlacementSkill("speaking")).toBe(false);
  });
});
