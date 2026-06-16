import Link from "next/link";
import type { GrowthReport } from "@/lib/growth/types";

export function ProgressOverview({ report }: { report: GrowthReport }) {
  const stats = [
    { label: "本周学习", value: `${report.overview.completedDays}/7 天` },
    { label: "连续学习", value: `${report.overview.studyStreak} 天` },
    { label: "待复习", value: `${report.overview.dueReviewCount} 项` },
    { label: "触达能力", value: `${report.overview.touchedSkillCount}/5 项` },
  ];

  return (
    <section className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm"
          >
            <span className="block text-sm text-stone-600">{stat.label}</span>
            <strong className="mt-2 block text-3xl font-semibold tabular-nums text-stone-950">
              {stat.value}
            </strong>
          </article>
        ))}
      </div>

      <section className="rounded-lg border border-red-200 bg-red-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-red-800">今日建议</p>
            <h2 className="mt-1 text-2xl font-semibold text-stone-950">
              先处理最影响进度的一项。
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {report.nextActions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-2 lg:grid-cols-3">
          {report.nextActions.map((action) => (
            <p
              key={`${action.id}-description`}
              className="rounded-lg border border-red-200 bg-white/70 p-3 text-sm leading-6 text-stone-700"
            >
              {action.description}
            </p>
          ))}
        </div>
      </section>
    </section>
  );
}
