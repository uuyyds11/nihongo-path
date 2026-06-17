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
    <section className="overflow-hidden rounded-lg border border-stone-300 bg-white shadow-sm">
      <div className="border-b border-stone-200 bg-green-50 px-5 py-6 sm:px-6">
        <CheckCircle2 aria-hidden="true" className="size-10 text-green-700" strokeWidth={1.8} />
        <h2 className="mt-4 text-balance text-3xl font-semibold text-stone-950">
          今天这轮完成了
        </h2>
        <p className="mt-2 max-w-[62ch] text-pretty leading-7 text-stone-600">
          {summary.nextAction}
        </p>
      </div>
      <dl className="grid grid-cols-2 divide-x divide-y divide-stone-200 sm:grid-cols-4 sm:divide-y-0">
        <SummaryMetric label="计划" value={`${targetMinutes} 分钟`} icon={Target} />
        <SummaryMetric label="完成题目" value={String(summary.completedTaskCount)} />
        <SummaryMetric label="正确率" value={`${accuracy}%`} />
        <SummaryMetric label="重练完成" value={String(summary.retryTaskCount)} icon={RotateCcw} />
      </dl>
      <div className="flex flex-wrap gap-3 border-t border-stone-200 px-5 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          返回仪表盘
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </Link>
        <Link
          href="/review"
          className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-950 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          查看复习
        </Link>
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
    <div className="min-w-0 p-5 sm:p-6">
      <div className="flex items-center gap-2 text-stone-600">
        {Icon ? <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} /> : null}
        <dt className="text-sm">{label}</dt>
      </div>
      <dd className="mt-2 truncate text-2xl font-semibold tabular-nums text-stone-950">{value}</dd>
    </div>
  );
}
