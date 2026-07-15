"use client";

import { Clock3, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { DailyGoalMinutes } from "@/lib/learning/core-types";
import { cn } from "@/lib/utils";

const minuteOptions = [10, 15, 20] as const;

const goalDescriptions: Record<DailyGoalMinutes, string> = {
  10: "轻量保持：只处理最重要的复习，适合疲劳或想保连续性的日子。",
  15: "标准节奏：复习和新内容保持平衡。",
  20: "完整推进：适合精力更足时多走一小步。",
};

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
      className="flex flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.055)] ring-1 ring-black/5 sm:flex-row sm:items-center sm:justify-between"
      aria-labelledby="daily-goal-title"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-stone-950 text-white">
          <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <div>
          <h2 id="daily-goal-title" className="text-balance text-sm font-semibold text-stone-950">
            每日学习目标
          </h2>
          <p className="text-pretty text-sm text-stone-600">
            {goalDescriptions[selected]}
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
        <div className="inline-grid grid-cols-3 rounded-full bg-stone-100 p-1.5 ring-1 ring-black/5">
          {minuteOptions.map((minutes) => (
            <button
              key={minutes}
              type="button"
              disabled={disabled || isSaving}
              aria-pressed={selected === minutes}
              className={cn(
                "min-h-10 rounded-full px-4 text-sm font-semibold tabular-nums transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60",
                selected === minutes
                  ? "bg-red-600 text-white shadow-[0_10px_24px_rgba(220,38,38,0.22)]"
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
