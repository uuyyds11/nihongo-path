import { ArrowRight, CheckCircle2, Clock, ListChecks } from "lucide-react";
import Link from "next/link";
import type { DailyTask } from "@/lib/learning/types";

export function TodayCard({ tasks }: { tasks: DailyTask[] }) {
  const totalMinutes = tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0);
  const firstTask = tasks[0];
  const visibleTasks = tasks.slice(0, 4);
  const remainingCount = Math.max(0, tasks.length - visibleTasks.length);

  return (
    <section className="overflow-hidden rounded-[36px] bg-black/5 p-1.5 shadow-[0_28px_80px_rgba(8,8,7,0.22)]">
      <div className="overflow-hidden rounded-[30px] bg-[#080807] p-5 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] sm:p-7">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,0.95fr)_minmax(380px,0.82fr)] xl:items-stretch">
        <div className="flex min-h-[360px] flex-col justify-between gap-8">
          <div>
            <p className="text-sm font-semibold text-red-200">今日工作台</p>
            <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              今天先完成下一道题。
            </h1>
            <p className="mt-5 max-w-[64ch] text-pretty text-base leading-8 text-stone-300">
              到期复习和薄弱内容会排在前面。你只需要继续当前队列，答错内容会稍后换一种形式回来。
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-end">
            <Link
              href="/today"
              className="group inline-flex min-h-13 w-fit items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-semibold text-stone-950 shadow-[0_16px_40px_rgba(255,255,255,0.14)] transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-stone-100 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
            >
              开始或继续学习
              <span className="grid size-9 place-items-center rounded-full bg-red-600 text-white transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px">
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </span>
            </Link>
            <div className="grid gap-2 sm:grid-cols-2">
              <Metric label="小任务" value={String(tasks.length)} />
              <Metric label="预计时间" value={`${totalMinutes} 分钟`} />
            </div>
          </div>
        </div>

        <div className="rounded-[28px] bg-white/[0.06] p-1.5 ring-1 ring-white/10">
          <div className="rounded-[22px] bg-white/[0.055] p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-red-200">
                <ListChecks aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="font-semibold text-white">今日队列</h2>
                <p className="text-sm text-stone-300">
                  下一步：{firstTask?.title ?? "等待安排"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm tabular-nums text-stone-200">
              {totalMinutes} 分钟
            </span>
          </div>

          <ol className="mt-4 grid gap-2" aria-label="今日任务">
            {visibleTasks.map((task, index) => (
              <li
                key={task.id}
                className="grid grid-cols-[auto_1fr_auto] gap-3 rounded-2xl bg-white/[0.06] px-3 py-3 ring-1 ring-white/10"
              >
                <span className="mt-0.5 grid size-7 place-items-center rounded-full bg-white/10 text-xs font-semibold text-stone-200">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <span className="block text-pretty text-sm font-semibold text-white">
                    {task.title}
                  </span>
                  <span className="mt-1 block line-clamp-2 text-pretty text-sm leading-5 text-stone-300">
                    {task.description}
                  </span>
                </div>
                <span className="flex items-start gap-1 pt-0.5 text-sm tabular-nums text-stone-300">
                  <Clock aria-hidden="true" className="mt-0.5 size-3.5" strokeWidth={1.8} />
                  {task.estimatedMinutes}
                </span>
              </li>
            ))}
          </ol>

          {remainingCount > 0 ? (
            <p className="mt-3 text-sm text-stone-300">还有 {remainingCount} 个任务会在学习页继续显示。</p>
          ) : null}

          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-white/[0.08] px-3 py-3 text-sm text-stone-200">
            <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-300" />
            进度自动保存，可以随时回来继续。
          </p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.08] px-4 py-3 ring-1 ring-white/10">
      <span className="block text-xs font-semibold text-stone-400">{label}</span>
      <strong className="mt-1 block text-xl font-semibold tabular-nums text-white">{value}</strong>
    </div>
  );
}
