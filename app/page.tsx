import { AppShell } from "@/components/app-shell";
import { RouteMap } from "@/components/dashboard/route-map";
import { StatsStrip } from "@/components/dashboard/stats-strip";
import { TodayCard } from "@/components/dashboard/today-card";
import { getDashboardData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getDashboardData();

  return (
    <AppShell>
      <main className="grid gap-5">
        <TodayCard tasks={data.plan.tasks} />
        <StatsStrip
          streak={data.streak}
          completedKanaCount={data.completedKanaCount}
          totalKanaCount={data.totalKanaCount}
          dueReviewCount={data.dueReviewCount}
        />
        <RouteMap stages={data.route} currentCode={data.plan.stageCode} />
      </main>
    </AppShell>
  );
}
