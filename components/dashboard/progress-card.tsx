import { ArrowRight, LineChart } from "lucide-react";
import Link from "next/link";

export function ProgressCard() {
  return (
    <section className="rounded-[30px] bg-black/5 p-1.5 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
      <div className="h-full rounded-[24px] bg-white p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] sm:p-6">
      <div className="grid h-full gap-8 md:content-between">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-stone-100 text-red-700">
            <LineChart aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <div>
            <p className="text-sm font-semibold text-red-700">成长复盘</p>
            <h2 className="mt-1 text-balance text-2xl font-semibold tracking-tight text-stone-950">
              看本周证据，再决定下一步。
            </h2>
            <p className="mt-2 max-w-[58ch] text-sm leading-6 text-stone-600">
              复盘会整理最近学习、薄弱项和建议动作，适合每周快速检查一次。
            </p>
          </div>
        </div>
        <Link
          href="/progress"
          className="group inline-flex min-h-12 w-fit items-center gap-3 rounded-full bg-stone-950 py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-stone-800 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          打开复盘
          <span className="grid size-9 place-items-center rounded-full bg-white/10 transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px">
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </span>
        </Link>
      </div>
      </div>
    </section>
  );
}
