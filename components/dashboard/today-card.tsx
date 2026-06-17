import { ArrowRight, CheckCircle2, Clock, ListChecks } from "lucide-react";
import Link from "next/link";
import type { DailyTask } from "@/lib/learning/types";

export function TodayCard({ tasks }: { tasks: DailyTask[] }) {
  const totalMinutes = tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0);
  const firstTask = tasks[0];

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(360px,1fr)] xl:items-stretch">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-red-800">今日工作台</p>
            <h1 className="mt-3 max-w-2xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
              今天先完成下一道题。
            </h1>
            <p className="mt-4 max-w-[60ch] text-pretty text-base leading-7 text-stone-600">
              系统会把到期复习和薄弱内容排在前面。你只需要从当前队列继续，答错内容会稍后回到练习里。
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
            <Link
              href="/today"
              className="inline-flex min-h-12 w-fit items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              开始或继续学习
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </Link>
            <p className="text-sm leading-6 text-stone-500">
              {tasks.length} 个小任务，预计 {totalMinutes} 分钟。
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-red-50 text-red-800">
                <ListChecks aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="font-semibold text-stone-950">今日队列</h2>
                <p className="text-sm text-stone-500">
                  下一步：{firstTask?.title ?? "等待安排"}
                </p>
              </div>
            </div>
            <span className="text-sm tabular-nums text-stone-500">{totalMinutes} 分钟</span>
          </div>

          <ol className="mt-3 grid gap-2" aria-label="今日任务">
            {tasks.map((task, index) => (
              <li
                key={task.id}
                className="grid grid-cols-[auto_1fr_auto] gap-3 rounded-lg px-2 py-2"
              >
                <span className="mt-0.5 grid size-6 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <span className="block text-pretty text-sm font-semibold text-stone-950">
                    {task.title}
                  </span>
                  <span className="mt-1 block text-pretty text-sm leading-5 text-stone-600">
                    {task.description}
                  </span>
                </div>
                <span className="flex items-start gap-1 pt-0.5 text-sm tabular-nums text-stone-500">
                  <Clock aria-hidden="true" className="mt-0.5 size-3.5" strokeWidth={1.8} />
                  {task.estimatedMinutes}
                </span>
              </li>
            ))}
          </ol>

          <p className="mt-3 flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-600">
            <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-700" />
            进度自动保存，可以随时回来继续。
          </p>
        </div>
      </div>
    </section>
  );
}
