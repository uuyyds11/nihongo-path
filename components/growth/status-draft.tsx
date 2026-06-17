export function StatusDraft({ draft }: { draft: string }) {
  return (
    <section className="grid gap-3 rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm">
      <div>
        <p className="text-sm font-semibold text-red-800">状态更新草稿</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">
          每周复盘可以直接从这里开始。
        </h2>
      </div>
      <div className="rounded-lg border border-stone-200 bg-white p-4">
        <p className="text-sm leading-7 text-stone-800">{draft}</p>
      </div>
    </section>
  );
}
