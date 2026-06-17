import { CheckCircle2, RotateCcw, Target } from "lucide-react";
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
    <section className="overflow-hidden rounded-lg border border-[#d8ddd4] bg-[#fbfcf8] shadow-[0_1px_2px_rgb(29_36_32_/_0.05)]">
      <div className="border-b border-[#e3e7df] px-5 py-6 sm:px-6">
        <span className="grid size-14 place-items-center rounded-full bg-[#edf7f0] text-[#21643a]">
          <CheckCircle2 aria-hidden="true" className="size-8" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-balance text-3xl font-semibold text-[#1d2420]">今天的学习完成了</h2>
        <p className="mt-2 max-w-[62ch] text-pretty leading-7 text-[#66716a]">
          {summary.nextAction}
        </p>
      </div>
      <dl className="grid grid-cols-2 divide-x divide-y divide-[#e3e7df] sm:grid-cols-4 sm:divide-y-0">
        <SummaryMetric label="计划" value={`${targetMinutes} 分钟`} icon={Target} />
        <SummaryMetric label="完成题目" value={String(summary.completedTaskCount)} />
        <SummaryMetric label="正确率" value={`${accuracy}%`} />
        <SummaryMetric label="重练完成" value={String(summary.retryTaskCount)} icon={RotateCcw} />
      </dl>
      <div className="flex flex-wrap gap-3 border-t border-[#e3e7df] px-5 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg bg-[#243d66] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1b3154] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66]"
        >
          返回仪表盘
        </Link>
        <Link
          href="/review"
          className="inline-flex min-h-11 items-center rounded-lg border border-[#cfd7ce] bg-white px-5 text-sm font-semibold text-[#1d2420] transition-colors hover:bg-[#f5f6f3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66]"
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
      <div className="flex items-center gap-2 text-[#66716a]">
        {Icon ? <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} /> : null}
        <dt className="text-sm">{label}</dt>
      </div>
      <dd className="mt-2 truncate text-2xl font-semibold tabular-nums text-[#1d2420]">{value}</dd>
    </div>
  );
}
