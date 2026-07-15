"use client";

import React from "react";
import { Check } from "lucide-react";
import { listeningLessonStages, type ListeningLessonStage } from "@/lib/learning/listening-lesson";
import { cn } from "@/lib/utils";

const labels: Record<ListeningLessonStage, string> = {
  blind_listen: "盲听",
  intensive_listen: "精听",
  shadowing: "跟读",
  retell: "复述",
  completed: "完成",
};

export function ListeningStageProgress({ currentStage, reviewStage, onReview }: {
  currentStage: ListeningLessonStage;
  reviewStage?: ListeningLessonStage | null;
  onReview?: (stage: ListeningLessonStage) => void;
}) {
  const currentIndex = listeningLessonStages.indexOf(currentStage);
  return (
    <nav aria-label="听说训练进度" className="overflow-x-auto border-b border-stone-200 pb-4">
      <ol className="grid min-w-[520px] grid-cols-4 gap-2">
        {listeningLessonStages.slice(0, 4).map((stage, index) => {
          const complete = currentStage === "completed" || index < currentIndex;
          const active = (reviewStage ?? currentStage) === stage;
          const content = <><span className={cn("grid size-7 place-items-center rounded-full border text-xs", complete ? "border-emerald-700 bg-emerald-700 text-white" : active ? "border-red-700 text-red-800" : "border-stone-300 text-stone-500")}>{complete ? <Check aria-hidden="true" className="size-4" /> : index + 1}</span><span>{labels[stage]}</span></>;
          return <li key={stage}>{onReview && currentStage === "completed" ? <button type="button" aria-current={active ? "step" : undefined} className="inline-flex min-h-11 w-full items-center gap-2 text-sm font-semibold text-stone-700" onClick={() => onReview(stage)}>{content}</button> : <div aria-current={active ? "step" : undefined} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700">{content}</div>}</li>;
        })}
      </ol>
    </nav>
  );
}
