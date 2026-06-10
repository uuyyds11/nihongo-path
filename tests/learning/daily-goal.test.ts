import { describe, expect, it } from "vitest";
import { coerceDailyGoalMinutes, isDailyGoalMinutes } from "@/lib/learning/daily-goal";

describe("daily goal validation", () => {
  it("accepts only the supported minute budgets", () => {
    expect(isDailyGoalMinutes(10)).toBe(true);
    expect(isDailyGoalMinutes(15)).toBe(true);
    expect(isDailyGoalMinutes(20)).toBe(true);
    expect(isDailyGoalMinutes(5)).toBe(false);
    expect(isDailyGoalMinutes("15")).toBe(false);
  });

  it("defaults invalid values to 15 minutes", () => {
    expect(coerceDailyGoalMinutes(10)).toBe(10);
    expect(coerceDailyGoalMinutes(20)).toBe(20);
    expect(coerceDailyGoalMinutes(30)).toBe(15);
    expect(coerceDailyGoalMinutes(undefined)).toBe(15);
  });
});
