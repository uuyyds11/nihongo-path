import Link from "next/link";
import type { GrowthReport } from "@/lib/growth/types";

export function ProgressOverview({ report }: { report: GrowthReport }) {
  const stats = [
    { label: "本周学习", value: `${report.overview.completedDays}/7 天` },
    { label: "连续学习", value: `${report.overview.studyStreak} 天` },
    { label: "待复习", value: `${report.overview.dueReviewCount} 项` },
    { label: "触达能力", value: `${report.overview.touchedSkillCount}/5 项` },
  ];
  const primaryAction = report.nextActions[0];
  const supportingActions = report.nextActions.slice(1);

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(320px,0.55fr)] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-red-800">本周结论</p>
          <h2 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950">
            先处理最影响进度的一项。
          </h2>
          <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
            {primaryAction?.description ??
              "当前没有明显积压，今天可以按每日学习队列继续推进。"}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {primaryAction ? (
              <Link
                href={primaryAction.href}
                className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                {primaryAction.label}
              </Link>
            ) : null}
            {supportingActions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 transition-colors hover:border-red-300 hover:text-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-2 rounded-lg border border-stone-200 bg-white p-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center justify-between gap-3 border-b border-stone-100 py-2 last:border-b-0"
            >
              <span className="text-sm text-stone-600">{stat.label}</span>
              <strong className="text-xl font-semibold tabular-nums text-stone-950">
                {stat.value}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
