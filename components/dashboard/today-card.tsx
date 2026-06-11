import { ArrowRight, Clock } from "lucide-react";
import Link from "next/link";
import type { DailyTask } from "@/lib/learning/types";

export function TodayCard({ tasks }: { tasks: DailyTask[] }) {
  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(340px,1fr)] xl:items-end">
        <div>
          <p className="text-sm font-semibold text-red-800">今日路线</p>
          <h1 className="mt-3 max-w-2xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
            今天从下一道题开始。
          </h1>
          <p className="mt-4 max-w-[60ch] text-pretty text-base leading-7 text-stone-600">
            到期复习会排在前面，答错的内容稍后再练。进度会自动保存，随时可以回来继续。
          </p>
          <Link
            href="/today"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            开始或继续学习
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </Link>
        </div>
        <ol className="grid gap-2" aria-label="今日任务">
          {tasks.map((task) => (
            <li key={task.id} className="grid grid-cols-[1fr_auto] gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3">
              <div>
                <span className="block text-pretty text-sm font-semibold text-stone-950">{task.title}</span>
                <span className="mt-1 block text-pretty text-sm text-stone-600">{task.description}</span>
              </div>
              <span className="flex items-start gap-1 pt-0.5 text-sm tabular-nums text-stone-500">
                <Clock aria-hidden="true" className="mt-0.5 size-3.5" strokeWidth={1.8} />
                {task.estimatedMinutes} 分钟
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
