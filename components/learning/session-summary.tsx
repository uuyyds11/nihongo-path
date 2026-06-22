import { ArrowRight, CheckCircle2, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import type { DailyGoalMinutes, SessionSummaryRecord } from "@/lib/learning/core-types";

export function SessionSummary({
  summary,
  targetMinutes,
}: {
  summary: SessionSummaryRecord;
  targetMinutes: DailyGoalMinutes;
}) {
  const accuracy =
    summary.completedTaskCount > 0
      ? Math.round((summary.correctCount / summary.completedTaskCount) * 100)
      : 0;

  return (
    <section className="overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]">
      <div className="overflow-hidden rounded-[28px] bg-white">
      <div className="bg-emerald-50/80 px-5 py-7 sm:px-6">
        <span className="grid size-14 place-items-center rounded-full bg-emerald-700 text-white shadow-[0_14px_30px_rgba(4,120,87,0.18)]">
          <CheckCircle2 aria-hidden="true" className="size-7" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-balance text-3xl font-semibold text-stone-950">
          今天这轮完成了
        </h2>
        <p className="mt-2 max-w-[62ch] text-pretty leading-7 text-stone-600">
          {summary.nextAction}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-px bg-black/5 sm:grid-cols-4">
        <SummaryMetric label="计划" value={`${targetMinutes} 分钟`} icon={Target} />
        <SummaryMetric label="完成题目" value={String(summary.completedTaskCount)} />
        <SummaryMetric label="正确率" value={`${accuracy}%`} />
        <SummaryMetric label="重练完成" value={String(summary.retryTaskCount)} icon={RotateCcw} />
      </dl>
      <div className="flex flex-wrap gap-3 px-5 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-red-500 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          返回仪表盘
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </Link>
        <Link
          href="/review"
          className="inline-flex min-h-11 items-center rounded-full bg-stone-100 px-5 text-sm font-semibold text-stone-950 ring-1 ring-black/5 transition hover:bg-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          查看复习
        </Link>
      </div>
      </div>
    </section>
  );
}

function SummaryMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof Target;
}) {
  return (
    <div className="min-w-0 bg-white p-5 sm:p-6">
      <div className="flex items-center gap-2 text-stone-600">
        {Icon ? <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} /> : null}
        <dt className="text-sm">{label}</dt>
      </div>
      <dd className="mt-2 truncate text-2xl font-semibold tabular-nums text-stone-950">{value}</dd>
    </div>
  );
}
