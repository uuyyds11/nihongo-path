import { ArrowRight, CheckCircle2, Headphones, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import React from "react";
import { buildSessionClosure } from "@/lib/learning/session-closure";
import type { DailyGoalMinutes, SessionSummaryRecord } from "@/lib/learning/core-types";
import { cn } from "@/lib/utils";

export function SessionSummary({
  summary,
  targetMinutes,
}: {
  summary: SessionSummaryRecord;
  targetMinutes: DailyGoalMinutes;
}) {
  const closure = buildSessionClosure(summary, targetMinutes);

  return (
    <section className="overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]">
      <div className="overflow-hidden rounded-[28px] bg-white">
        <div className="grid gap-6 bg-[#080807] px-5 py-7 text-white sm:px-6 lg:grid-cols-[1fr_280px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-red-100 ring-1 ring-white/10">
              <CheckCircle2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {closure.modeLabel}
            </span>
            <h2 className="mt-4 max-w-3xl text-balance text-3xl font-semibold leading-tight sm:text-4xl">
              {closure.headline}
            </h2>
            <p className="mt-3 max-w-[66ch] text-pretty leading-7 text-stone-300">
              {closure.coachNote}
            </p>
          </div>
          <div className="self-end rounded-[24px] bg-white/[0.07] p-4 ring-1 ring-white/10">
            <p className="text-sm font-semibold text-red-100">{closure.nextStepTitle}</p>
            <p className="mt-2 text-sm leading-6 text-stone-300">{closure.nextStepDetail}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-px bg-black/5 sm:grid-cols-4">
          <SummaryMetric label="计划" value={`${targetMinutes} 分钟`} icon={Target} />
          <SummaryMetric label="完成题目" value={String(summary.completedTaskCount)} />
          <SummaryMetric label="正确率" value={`${closure.accuracy}%`} />
          <SummaryMetric label="重练完成" value={String(summary.retryTaskCount)} icon={RotateCcw} />
        </dl>
        <div className="grid gap-4 border-t border-black/5 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-stone-950">薄弱项记录</p>
            <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
              {closure.weakPointLabel}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <SummaryAction action={closure.primaryAction} />
            {closure.secondaryActions.map((action) => (
              <SummaryAction key={action.href} action={action} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SummaryAction({
  action,
}: {
  action: ReturnType<typeof buildSessionClosure>["primaryAction"];
}) {
  const Icon = action.href === "/listening" ? Headphones : ArrowRight;

  return (
    <Link
      href={action.href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600",
        action.variant === "primary"
          ? "bg-red-600 text-white shadow-[0_12px_28px_rgba(220,38,38,0.22)] hover:bg-red-500"
          : "bg-stone-100 text-stone-950 ring-1 ring-black/5 hover:bg-stone-200",
      )}
    >
      {action.label}
      {action.variant === "primary" || action.href === "/listening" ? (
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
      ) : null}
    </Link>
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
