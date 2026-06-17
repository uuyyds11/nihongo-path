"use client";

import { Clock3 } from "lucide-react";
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
      className="flex flex-col gap-3 rounded-lg border border-[#d8ddd4] bg-[#fbfcf8] p-4 shadow-[0_1px_2px_rgb(29_36_32_/_0.05)] sm:flex-row sm:items-center sm:justify-between"
      aria-labelledby="daily-goal-title"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-[#eef3fb] text-[#243d66]">
          <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <div>
          <h2 id="daily-goal-title" className="text-balance text-sm font-semibold text-[#1d2420]">
            每日学习目标
          </h2>
          <p className="text-pretty text-sm text-[#66716a]">
            新目标会用于之后创建的学习安排。
          </p>
        </div>
      </div>
      <div className="inline-grid grid-cols-3 rounded-lg border border-[#d8ddd4] bg-[#eef0eb] p-1">
        {minuteOptions.map((minutes) => (
          <button
            key={minutes}
            type="button"
            disabled={disabled || isSaving}
            aria-pressed={selected === minutes}
            className={cn(
              "min-h-9 rounded-md px-4 text-sm font-semibold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66] disabled:cursor-not-allowed disabled:opacity-60",
              selected === minutes
                ? "bg-white text-[#1d2420] shadow-sm"
                : "text-[#66716a] hover:bg-white/70 hover:text-[#1d2420]",
            )}
            onClick={() => void selectGoal(minutes)}
          >
            {minutes} 分钟
          </button>
        ))}
      </div>
    </section>
  );
}
