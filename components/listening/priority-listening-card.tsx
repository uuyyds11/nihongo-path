import { ArrowRight, Headphones } from "lucide-react";
import Link from "next/link";
import React from "react";
import {
  loopPhaseLabel,
  loopStageLabel,
} from "@/lib/listening/loop-schedule";
import type { ListeningPriorityData } from "@/lib/listening/types";

export function PriorityListeningCard({
  priority,
}: {
  priority: ListeningPriorityData;
}) {
  return (
    <section className="grid gap-4 rounded-[28px] bg-white p-5 ring-1 ring-black/5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
      <div className="flex min-w-0 items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-800">
          <Headphones aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-red-800">当前第一优先级</p>
          <h2 className="mt-1 text-balance text-xl font-semibold text-stone-950">
            继续 {priority.track.title}
          </h2>
          <p className="mt-2 text-pretty text-sm leading-6 text-stone-600">
            第 {priority.loop.stageNumber} 阶 · {loopStageLabel(priority.loop.stage)} · {loopPhaseLabel(priority.loop.phase)}
          </p>
        </div>
      </div>
      <Link
        href={`/listening/${priority.track.knowledgeItemId}`}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500"
      >
        继续听说训练
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
