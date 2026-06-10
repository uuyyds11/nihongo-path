import type { DailyGoalMinutes } from "@/lib/learning/core-types";

export const defaultDailyGoalMinutes: DailyGoalMinutes = 15;
export const dailyGoalMinuteOptions = [10, 15, 20] as const;

export function isDailyGoalMinutes(value: unknown): value is DailyGoalMinutes {
  return value === 10 || value === 15 || value === 20;
}

export function coerceDailyGoalMinutes(value: unknown): DailyGoalMinutes {
  return isDailyGoalMinutes(value) ? value : defaultDailyGoalMinutes;
}
