import { ArrowRight, LineChart } from "lucide-react";
import Link from "next/link";

export function ProgressCard() {
  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-red-800 ring-1 ring-stone-200">
            <LineChart aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <div>
            <p className="text-sm font-semibold text-red-800">成长复盘</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-950">
              查看本周学习证据和下一步重点。
            </h2>
          </div>
        </div>
        <Link
          href="/progress"
          className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-800 transition-colors hover:border-red-300 hover:text-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          打开复盘
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </Link>
      </div>
    </section>
  );
}
