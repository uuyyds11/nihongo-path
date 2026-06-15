import { AppShell } from "@/components/app-shell";
import { PlacementFlow } from "@/components/placement/placement-flow";

export default function PlacementPage() {
  return (
    <AppShell>
      <main className="grid max-w-4xl gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">水平测评</p>
          <h1 className="mt-2 text-balance text-3xl font-semibold text-stone-950 sm:text-4xl">
            用几道题找到合适的起点。
          </h1>
          <p className="mt-3 max-w-[62ch] text-pretty leading-7 text-stone-600">
            题目会根据回答调整难度。不会因为测评结果直接把课程标记为掌握。
          </p>
        </section>
        <PlacementFlow />
      </main>
    </AppShell>
  );
}
