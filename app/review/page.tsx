import { AppShell } from "@/components/app-shell";
import { getReviewData } from "@/lib/app-data";
import { ArrowRight, Inbox, ListChecks, RotateCcw } from "lucide-react";
import { PremiumMetric, PremiumPageHero, PremiumSurface } from "@/components/ui/premium-page";
import { PremiumActionLink, PremiumStatusPanel } from "@/components/ui/premium-state";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const data = await getReviewData();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6 overflow-x-hidden">
        <PremiumPageHero
          eyebrow="复习队列"
          title="把薄弱内容留在视野里。"
          description="认读、听音、平片互认和发音里的不稳定项目会聚合在这里，并继续回到今日学习。"
          icon={RotateCcw}
          aside={<PremiumMetric label="当前待处理" value={`${data.totalCount} 项`} />}
        />

        <PremiumSurface>
          {data.totalCount === 0 ? (
            <PremiumStatusPanel
              icon={Inbox}
              title="暂时没有待复习内容"
              description="完成今日学习或五十音练习后，容易忘、答错、发音不稳的内容会出现在这里。"
              actions={
                <PremiumActionLink href="/today" icon={ArrowRight}>
                  开始今日学习
                </PremiumActionLink>
              }
              className="min-h-80 shadow-none"
            />
          ) : (
            <div className="grid gap-5">
              {data.groups.map((group) => (
                <section key={group.id} className="grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-xl font-semibold text-stone-950">
                      <ListChecks aria-hidden="true" className="size-5 text-red-800" strokeWidth={1.8} />
                      {group.title}
                    </h2>
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600 ring-1 ring-black/5">
                      {group.items.length} 项
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {group.items.map((item) => (
                      <article
                        key={item.id}
                        className="grid gap-3 rounded-[20px] bg-stone-50 p-4 ring-1 ring-black/5 transition hover:bg-white hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                      >
                        <strong className="min-w-0 text-stone-950">{item.label}</strong>
                        <span className="w-fit rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-800">
                          {item.statusLabel}
                        </span>
                        <small className="text-sm tabular-nums text-stone-500">{item.detail}</small>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </PremiumSurface>
      </main>
    </AppShell>
  );
}
