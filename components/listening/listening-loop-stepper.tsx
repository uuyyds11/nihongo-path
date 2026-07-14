import React from "react";
import type {
  ListeningLoopPhase,
  ListeningLoopView,
} from "@/lib/listening/types";
import { cn } from "@/lib/utils";

const stageLabels = ["初学", "当天", "D1", "D2", "D4", "D7", "D14", "D28"];
const phaseLabels: Record<ListeningLoopPhase, string> = {
  blind_listening: "盲听",
  intensive_listening: "逐句精听",
  shadowing: "跟读",
  retelling: "复述",
};

export function ListeningLoopStepper({ loop }: { loop: ListeningLoopView }) {
  const currentIndex = loop.stageNumber - 1;
  const currentStageLabel = stageLabels[currentIndex];

  return (
    <section
      className="grid gap-4 rounded-[28px] bg-white p-5 ring-1 ring-black/5 sm:p-6"
      aria-label="八阶听说闭环进度"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-red-800">
            第 {loop.stageNumber} 阶 · {currentStageLabel}
          </p>
          <h2 className="mt-1 text-balance text-xl font-semibold text-stone-950">
            当前步骤：{phaseLabels[loop.phase]}
          </h2>
        </div>
        <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold tabular-nums text-stone-600">
          {loop.stageNumber} / {loop.stageCount}
        </span>
      </div>

      <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {stageLabels.map((label, index) => {
          const active = index === currentIndex && loop.status !== "passed";
          const completed = loop.status === "passed" || index < currentIndex;
          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={cn(
                "grid min-h-14 place-items-center rounded-xl px-2 text-center text-xs font-semibold tabular-nums ring-1 ring-black/5",
                active && "bg-red-600 text-white ring-red-600",
                completed && !active && "bg-stone-900 text-white",
                !active && !completed && "bg-stone-100 text-stone-500",
              )}
            >
              {label}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
