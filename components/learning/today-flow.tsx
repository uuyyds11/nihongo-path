"use client";

import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { KanaDailyTask } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

const stepLabels = ["预览", "复习", "学习", "练习", "小测", "总结"];

const taskTypeLabels: Record<KanaDailyTask["taskType"], string> = {
  review: "复习",
  learn: "学习",
  practice: "练习",
  quiz: "小测",
};

export function TodayFlow({ tasks }: { tasks: KanaDailyTask[] }) {
  const [step, setStep] = useState(0);
  const activeTask = useMemo(() => tasks[Math.min(Math.max(step - 1, 0), tasks.length - 1)], [step, tasks]);
  const isSummary = step === stepLabels.length - 1;

  async function advance() {
    const nextStep = Math.min(stepLabels.length - 1, step + 1);
    setStep(nextStep);
    if (nextStep === stepLabels.length - 1) {
      await fetch("/api/daily/complete", { method: "POST" });
    }
  }

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6" aria-label="今日学习步骤">
        {stepLabels.map((label, index) => (
          <button
            key={label}
            className={cn(
              "min-h-11 rounded-lg border px-3 text-sm font-medium text-stone-600",
              index === step ? "border-red-700 bg-white text-stone-950" : "border-stone-200 bg-stone-50"
            )}
            type="button"
            onClick={() => setStep(index)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid min-h-72 content-center rounded-lg border border-stone-200 bg-white p-5">
        {step === 0 ? (
          <div>
            <p className="text-sm font-semibold text-red-800">学习预览</p>
            <h1 className="mt-3 max-w-2xl text-balance text-4xl font-semibold leading-tight text-stone-950">
              今天有 {tasks.length} 个专注任务。
            </h1>
            <p className="mt-4 max-w-[62ch] text-pretty leading-7 text-stone-600">
              按顺序完成一轮。范围保持小，结束要清楚，薄弱项交给明天复习。
            </p>
            <div className="mt-5 grid gap-2">
              {tasks.map((task) => (
                <article key={task.id} className="rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <strong className="text-stone-950">{task.title}</strong>
                  <span className="ml-3 text-sm text-stone-500">{task.estimatedMinutes} 分钟</span>
                </article>
              ))}
            </div>
          </div>
        ) : isSummary ? (
          <div>
            <CheckCircle2 aria-hidden="true" className="size-10 text-green-700" strokeWidth={1.8} />
            <h1 className="mt-3 max-w-2xl text-balance text-4xl font-semibold leading-tight text-stone-950">今天的学习完成了。</h1>
            <p className="mt-4 max-w-[62ch] text-pretty leading-7 text-stone-600">
              练习结果会保存下来。复习页会继续提醒你关注薄弱内容。
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-semibold text-red-800">{taskTypeLabels[activeTask.taskType]}</p>
            <h1 className="mt-3 max-w-2xl text-balance text-4xl font-semibold leading-tight text-stone-950">{activeTask.title}</h1>
            <p className="mt-4 max-w-[62ch] text-pretty leading-7 text-stone-600">{activeTask.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                href={activeTask.href}
              >
                开始这个任务
              </a>
              <span className="text-sm text-stone-500">
                {activeTask.targetItemIds.length > 0 ? `目标 ${activeTask.targetItemIds.length} 个假名` : "根据当前进度自动安排"}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex justify-between gap-3">
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 px-4 text-sm font-semibold text-stone-950 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          onClick={() => setStep(Math.max(0, step - 1))}
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
          返回
        </button>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          onClick={() => void advance()}
        >
          {isSummary ? "已完成" : "继续"}
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </button>
      </div>
    </section>
  );
}
