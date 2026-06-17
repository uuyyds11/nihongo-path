import { AppShell } from "@/components/app-shell";
import { getReviewData } from "@/lib/app-data";
import { ArrowRight, Inbox, ListChecks, RotateCcw } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const data = await getReviewData();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6">
        <section className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
              复习队列
            </p>
            <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
              把薄弱内容留在视野里。
            </h1>
            <p className="mt-4 max-w-[64ch] text-pretty leading-7 text-stone-600">
              这里会聚合认读、听音、平片互认和发音里的不稳定项目。先从到期内容开始，系统会继续把它们排回今日学习。
            </p>
          </div>
          <div className="rounded-lg border border-stone-300 bg-stone-50 px-5 py-4">
            <p className="text-xs font-semibold uppercase text-stone-500">待处理</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-stone-950">{data.totalCount}</p>
          </div>
        </section>

        <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
          {data.totalCount === 0 ? (
            <div className="grid min-h-80 place-items-center rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center">
              <div className="max-w-md">
                <Inbox aria-hidden="true" className="mx-auto size-10 text-stone-500" strokeWidth={1.8} />
                <h2 className="mt-4 text-balance text-2xl font-semibold text-stone-950">
                  暂时没有待复习内容
                </h2>
                <p className="mt-2 text-pretty leading-7 text-stone-600">
                  完成今日学习或五十音练习后，容易忘、答错、发音不稳的内容会出现在这里。
                </p>
                <Link
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
                  href="/today"
                >
                  开始今日学习
                  <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-5">
              {data.groups.map((group) => (
                <section key={group.id} className="grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-xl font-semibold text-stone-950">
                      <ListChecks aria-hidden="true" className="size-5 text-red-800" strokeWidth={1.8} />
                      {group.title}
                    </h2>
                    <span className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-600">
                      {group.items.length} 项
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {group.items.map((item) => (
                      <article
                        key={item.id}
                        className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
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
        </section>
      </main>
    </AppShell>
  );
}
