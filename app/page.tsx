import { AppShell } from "@/components/app-shell";
import { RouteMap } from "@/components/dashboard/route-map";
import { StatsStrip } from "@/components/dashboard/stats-strip";
import { TodayCard } from "@/components/dashboard/today-card";
import { LearningPathBanner } from "@/components/dashboard/learning-path-banner";
import { ProgressCard } from "@/components/dashboard/progress-card";
import { StartingPoint } from "@/components/placement/starting-point";
import { getDashboardData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getDashboardData();

  return (
    <AppShell>
      <main className="grid gap-5">
        {!data.learningPreference ? <StartingPoint /> : null}
        <TodayCard tasks={data.plan.tasks} />
        <LearningPathBanner
          preference={data.learningPreference}
          pendingCount={data.pendingConfirmationCount}
        />
        <ProgressCard />
        <StatsStrip
          streak={data.streak}
          completedKanaCount={data.completedKanaCount}
          totalKanaCount={data.totalKanaCount}
          dueReviewCount={data.dueReviewCount}
        />
        <RouteMap stages={data.route} />
      </main>
    </AppShell>
  );
}
