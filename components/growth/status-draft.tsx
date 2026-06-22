import { PremiumSurface } from "@/components/ui/premium-page";

export function StatusDraft({ draft }: { draft: string }) {
  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-red-800">状态更新草稿</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">
          每周复盘可以直接从这里开始。
        </h2>
      </div>
      <div className="rounded-[22px] bg-stone-50 p-5 ring-1 ring-black/5">
        <p className="text-sm leading-7 text-stone-800">{draft}</p>
      </div>
      </div>
    </PremiumSurface>
  );
}
