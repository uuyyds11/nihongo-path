import { ActivityTimeline } from "@/components/growth/activity-timeline";
import { ProgressOverview } from "@/components/growth/progress-overview";
import { SkillBalance } from "@/components/growth/skill-balance";
import { StatusDraft } from "@/components/growth/status-draft";
import { WeakPointList } from "@/components/growth/weak-point-list";
import { AppShell } from "@/components/app-shell";
import { PremiumMetric, PremiumPageHero } from "@/components/ui/premium-page";
import { getGrowthReport } from "@/lib/growth/service";
import { TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const report = await getGrowthReport();

  return (
    <AppShell>
      <main className="grid max-w-7xl gap-6 overflow-x-hidden">
        <PremiumPageHero
          eyebrow="成长复盘"
          title="把这一周的学习证据，整理成下一步行动。"
          description={`最近七天：${report.weekStart} 至 ${report.weekEnd}。从真实练习记录里看清节奏、薄弱点和下一步。`}
          icon={TrendingUp}
          aside={
            <div className="grid grid-cols-2 gap-2">
              <PremiumMetric label="本周学习" value={`${report.overview.completedDays}/7 天`} />
              <PremiumMetric label="连续学习" value={`${report.overview.studyStreak} 天`} />
              <PremiumMetric label="待复习" value={`${report.overview.dueReviewCount} 项`} />
              <PremiumMetric label="触达能力" value={`${report.overview.touchedSkillCount}/5`} />
            </div>
          }
        />

        <ProgressOverview report={report} />
        <SkillBalance skills={report.skillBalance} />
        <ActivityTimeline activity={report.activity} />
        <WeakPointList weakPoints={report.weakPoints} />
        <StatusDraft draft={report.statusDraft} />
      </main>
    </AppShell>
  );
}
