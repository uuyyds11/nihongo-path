"use client";

import { Clock3, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { DailyGoalMinutes } from "@/lib/learning/core-types";
import { cn } from "@/lib/utils";

const minuteOptions = [10, 15, 20] as const;

interface DailyGoalControlProps {
  value: DailyGoalMinutes;
  disabled?: boolean;
  onChange: (value: DailyGoalMinutes) => Promise<void>;
}

export function DailyGoalControl({
  value,
  disabled = false,
  onChange,
}: DailyGoalControlProps) {
  const [selected, setSelected] = useState<DailyGoalMinutes>(value);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setSelected(value);
  }, [value]);

  async function selectGoal(nextValue: DailyGoalMinutes) {
    if (nextValue === selected || disabled || isSaving) {
      return;
    }

    const previous = selected;
    setSelected(nextValue);
    setIsSaving(true);

    try {
      await onChange(nextValue);
    } catch {
      setSelected(previous);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      className="flex flex-col gap-4 rounded-lg border border-stone-300 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
      aria-labelledby="daily-goal-title"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-800">
          <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <div>
          <h2 id="daily-goal-title" className="text-balance text-sm font-semibold text-stone-950">
            每日学习目标
          </h2>
          <p className="text-pretty text-sm text-stone-600">
            调整后会用于下一次生成学习安排。
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isSaving ? (
          <span className="hidden items-center gap-1 text-sm text-stone-500 sm:inline-flex">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.8} />
            保存中
          </span>
        ) : null}
        <div className="inline-grid grid-cols-3 rounded-lg border border-stone-300 bg-stone-50 p-1">
          {minuteOptions.map((minutes) => (
            <button
              key={minutes}
              type="button"
              disabled={disabled || isSaving}
              aria-pressed={selected === minutes}
              className={cn(
                "min-h-9 rounded-md px-4 text-sm font-semibold tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60",
                selected === minutes
                  ? "bg-red-700 text-white"
                  : "text-stone-600 hover:bg-white hover:text-stone-950",
              )}
              onClick={() => void selectGoal(minutes)}
            >
              {minutes} 分钟
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
