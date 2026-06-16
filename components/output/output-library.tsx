"use client";

import { CheckCircle2, Mic, PenLine } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import type {
  OutputLevel,
  OutputTaskSummary,
  OutputTaskType,
} from "@/lib/output/types";
import { cn } from "@/lib/utils";

const filters: Array<{ value: "all" | OutputLevel; label: string }> = [
  { value: "all", label: "全部" },
  { value: "n5", label: "N5" },
  { value: "n4", label: "N4" },
  { value: "n3", label: "N3" },
  { value: "n2", label: "N2" },
  { value: "n1", label: "N1" },
];

const typeLabel: Record<OutputTaskType, string> = {
  retell: "复述",
  sentence_build: "造句",
  micro_writing: "短写作",
};

export function OutputLibrary({ tasks }: { tasks: OutputTaskSummary[] }) {
  const [level, setLevel] = useState<"all" | OutputLevel>("all");
  const visibleTasks = useMemo(
    () => (level === "all" ? tasks : tasks.filter((task) => task.level === level)),
    [level, tasks],
  );
  const practicedCount = tasks.filter((task) => task.progress.lastPracticedAt).length;

  return (
    <main className="grid max-w-6xl gap-7">
      <header className="border-b border-stone-300 pb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-red-800">输出实验室</p>
            <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
              把看懂和听懂，慢慢变成自己说得出来、写得出来。
            </h1>
            <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
              每个任务都围绕真实场景展开，先给你支架，再让你自己组织表达。
            </p>
          </div>
          <div className="flex gap-6 border-t border-stone-200 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-950">
                {tasks.length}
              </p>
              <p className="text-sm text-stone-600">输出任务</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-950">
                {practicedCount}
              </p>
              <p className="text-sm text-stone-600">已开始</p>
            </div>
          </div>
        </div>
      </header>

      <div
        className="flex gap-1 overflow-x-auto border-b border-stone-300 pb-3"
        aria-label="按等级筛选"
      >
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={level === filter.value}
            onClick={() => setLevel(filter.value)}
            className={cn(
              "min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
              level === filter.value
                ? "bg-red-700 text-white"
                : "text-stone-600 hover:bg-white hover:text-stone-950",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {visibleTasks.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2" aria-label="输出任务">
          {visibleTasks.map((task) => (
            <Link
              key={task.id}
              href={`/output/${task.id}`}
              className="group grid gap-4 rounded-lg border border-stone-300 bg-white p-5 hover:border-red-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">
                      {task.level.toUpperCase()}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">
                      {typeLabel[task.taskType]}
                    </span>
                    <span className="text-sm text-stone-500">{task.topicTitle}</span>
                  </div>
                  <h2 className="mt-3 text-balance text-xl font-semibold text-stone-950">
                    {task.title}
                  </h2>
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-stone-100 text-stone-700 group-hover:bg-red-700 group-hover:text-white">
                  {task.taskType === "retell" ? (
                    <Mic aria-hidden="true" className="size-4" />
                  ) : (
                    <PenLine aria-hidden="true" className="size-4" />
                  )}
                </span>
              </div>
              <p className="line-clamp-2 text-pretty text-sm leading-6 text-stone-600">
                {task.scenario}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200 pt-3 text-sm text-stone-600">
                <span>{task.keywords.slice(0, 3).join(" / ")}</span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                  {task.progress.status === "steady"
                    ? "已读稳"
                    : task.progress.lastPracticedAt
                      ? "继续练"
                      : "开始练习"}
                </span>
              </div>
            </Link>
          ))}
        </section>
      ) : (
        <section className="rounded-lg border border-stone-300 bg-white p-6">
          <h2 className="text-balance text-xl font-semibold text-stone-950">
            这个等级暂时没有输出任务
          </h2>
          <button
            type="button"
            onClick={() => setLevel("all")}
            className="mt-4 min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
          >
            查看全部任务
          </button>
        </section>
      )}
    </main>
  );
}
