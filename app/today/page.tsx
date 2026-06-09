import { AppShell } from "@/components/app-shell";
import { TodayFlow } from "@/components/learning/today-flow";
import { getDashboardData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const data = await getDashboardData();

  return (
    <AppShell>
      <main className="grid max-w-5xl gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">今日学习</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            按步骤完成今天这一轮。
          </h1>
        </section>
        <TodayFlow tasks={data.plan.tasks} />
      </main>
    </AppShell>
  );
}
