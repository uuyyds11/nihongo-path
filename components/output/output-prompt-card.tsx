import { BookOpenText, ListChecks } from "lucide-react";
import React from "react";
import type { OutputWorkspaceData } from "@/lib/output/types";
import { PremiumSurface } from "@/components/ui/premium-page";

export function OutputPromptCard({ task }: { task: OutputWorkspaceData }) {
  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-red-800">
          {task.level.toUpperCase()} · {task.topicTitle}
        </p>
        <h2 className="mt-2 text-balance text-2xl font-semibold leading-tight text-stone-950 sm:text-3xl">
          {task.title}
        </h2>
        <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
          {task.scenario}
        </p>
      </div>

      <section className="grid gap-3 rounded-[22px] bg-stone-100 p-4">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
          <BookOpenText aria-hidden="true" className="size-4 text-red-700" />
          任务提示
        </div>
        <p className="text-pretty text-sm leading-6 text-stone-700">{task.prompt}</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
            <ListChecks aria-hidden="true" className="size-4 text-red-700" />
            关键词
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {task.keywords.length > 0 ? (
              task.keywords.map((keyword) => (
                <span
                  key={keyword}
                  className="rounded-full bg-red-50 px-3 py-1 text-sm font-medium text-red-900"
                >
                  {keyword}
                </span>
              ))
            ) : (
              <span className="text-sm text-stone-600">本阶段先不显示关键词。</span>
            )}
          </div>
        </section>
        <section className="rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5">
          <p className="text-sm font-semibold text-stone-900">句型提醒</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {task.targetPatterns.length > 0 ? (
              task.targetPatterns.map((pattern) => (
                <span
                  key={pattern}
                  className="rounded-full bg-stone-100 px-3 py-1 text-sm font-medium text-stone-800"
                >
                  {pattern}
                </span>
              ))
            ) : (
              <span className="text-sm text-stone-600">这一题先把最短表达说顺即可。</span>
            )}
          </div>
        </section>
      </div>
      </div>
    </PremiumSurface>
  );
}
