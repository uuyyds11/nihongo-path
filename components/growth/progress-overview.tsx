import Link from "next/link";
import type { GrowthReport } from "@/lib/growth/types";
import { PremiumSurface } from "@/components/ui/premium-page";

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
    <PremiumSurface>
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
                className="inline-flex min-h-11 items-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                {primaryAction.label}
              </Link>
            ) : null}
            {supportingActions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="inline-flex min-h-11 items-center rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 transition hover:bg-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-1 rounded-[24px] bg-stone-100 p-1.5 ring-1 ring-black/5">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center justify-between gap-3 rounded-[18px] bg-white px-4 py-3"
            >
              <span className="text-sm text-stone-600">{stat.label}</span>
              <strong className="text-xl font-semibold tabular-nums text-stone-950">
                {stat.value}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </PremiumSurface>
  );
}
