import { ActivityTimeline } from "@/components/growth/activity-timeline";
import { ProgressOverview } from "@/components/growth/progress-overview";
import { SkillBalance } from "@/components/growth/skill-balance";
import { StatusDraft } from "@/components/growth/status-draft";
import { WeakPointList } from "@/components/growth/weak-point-list";
import { AppShell } from "@/components/app-shell";
import { getGrowthReport } from "@/lib/growth/service";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const report = await getGrowthReport();

  return (
    <AppShell>
      <main className="grid max-w-7xl gap-6">
        <section>
          <p className="text-sm font-semibold text-red-800">成长复盘</p>
          <h1 className="mt-2 max-w-4xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            把这一周的学习证据整理成下一步行动。
          </h1>
          <p className="mt-3 max-w-3xl text-pretty leading-7 text-stone-600">
            最近七天：{report.weekStart} 至 {report.weekEnd}
          </p>
        </section>

        <ProgressOverview report={report} />
        <SkillBalance skills={report.skillBalance} />
        <ActivityTimeline activity={report.activity} />
        <WeakPointList weakPoints={report.weakPoints} />
        <StatusDraft draft={report.statusDraft} />
      </main>
    </AppShell>
  );
}
