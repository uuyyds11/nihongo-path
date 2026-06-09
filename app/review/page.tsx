import { AppShell } from "@/components/app-shell";
import { getReviewData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const data = await getReviewData();

  return (
    <AppShell>
      <main className="grid max-w-5xl gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">复习</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            把薄弱内容留在视野里。
          </h1>
        </section>
        <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
          {data.totalCount === 0 ? (
            <div className="grid gap-3">
              <h2 className="text-2xl font-semibold text-stone-950">暂时没有待复习内容。</h2>
              <p className="max-w-[62ch] text-pretty leading-7 text-stone-600">
                完成五十音练习后，认读、听音、平片互认或发音的薄弱内容会出现在这里。
              </p>
              <a className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800" href="/today">
                开始今日学习
              </a>
            </div>
          ) : (
            <div className="grid gap-5">
              {data.groups.map((group) => (
                <section key={group.id} className="grid gap-2">
                  <h2 className="text-xl font-semibold text-stone-950">{group.title}</h2>
                  {group.items.map((item) => (
                    <article key={item.id} className="grid gap-2 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto]">
                      <strong className="text-stone-950">{item.label}</strong>
                      <span className="text-sm text-stone-600">{item.statusLabel}</span>
                      <small className="text-sm tabular-nums text-stone-500">{item.detail}</small>
                    </article>
                  ))}
                </section>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}
