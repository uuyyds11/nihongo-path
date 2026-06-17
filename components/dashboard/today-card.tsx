import { ArrowRight, BookMarked, Clock, Headphones, PenLine, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { DailyTask } from "@/lib/learning/types";

const taskIcons = {
  review: RotateCcw,
  learn: BookMarked,
  practice: PenLine,
  quiz: Headphones,
};

export function TodayCard({ tasks }: { tasks: DailyTask[] }) {
  const totalMinutes = tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0);

  return (
    <section className="overflow-hidden rounded-lg border border-[#d8ddd4] bg-[#fbfcf8] shadow-[0_1px_2px_rgb(29_36_32_/_0.06)]">
      <div className="grid gap-0 xl:grid-cols-[minmax(0,0.92fr)_minmax(360px,1fr)]">
        <div>
          <div className="p-5 sm:p-6 lg:p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#cdd5cc] bg-white px-3 py-1 text-sm font-medium text-[#59645d]">
              <Clock aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
              预计 {totalMinutes} 分钟
            </div>
            <h1 className="mt-5 max-w-2xl text-balance text-3xl font-semibold leading-tight text-[#1d2420] sm:text-4xl">
              今天从下一道题开始。
            </h1>
            <p className="mt-4 max-w-[60ch] text-pretty text-base leading-7 text-[#59645d]">
              到期复习会排在前面，答错的内容稍后再练。进度会自动保存，离开后也能从同一步继续。
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/today"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#243d66] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1b3154] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66]"
              >
                开始或继续学习
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </Link>
              <span className="text-sm text-[#66716a]">先复习，再学习，再小测</span>
            </div>
          </div>
        </div>
        <ol className="grid border-t border-[#d8ddd4] bg-white xl:border-l xl:border-t-0" aria-label="今日任务">
          {tasks.map((task) => (
            <li key={task.id} className="border-b border-[#e3e7df] last:border-b-0">
              <Link
                href={task.href}
                className="grid min-h-[92px] grid-cols-[auto_minmax(0,1fr)_auto] gap-3 px-4 py-4 transition-colors hover:bg-[#f7f9f3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#243d66] sm:px-5"
              >
                <span className="mt-0.5 grid size-9 place-items-center rounded-lg bg-[#eef2ea] text-[#243d66]">
                  {(() => {
                    const Icon = taskIcons[task.taskType];
                    return <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />;
                  })()}
                </span>
                <span className="min-w-0">
                  <span className="block text-pretty text-sm font-semibold text-[#1d2420]">{task.title}</span>
                  <span className="mt-1 block text-pretty text-sm leading-5 text-[#66716a]">{task.description}</span>
                </span>
                <span className="pt-0.5 text-sm tabular-nums text-[#66716a]">{task.estimatedMinutes} 分钟</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
