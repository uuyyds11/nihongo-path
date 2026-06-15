import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { PlacementResult } from "@/components/placement/placement-result";

export default function PlacementResultPage() {
  return (
    <AppShell>
      <main className="grid max-w-4xl gap-5">
        <h1 className="text-balance text-3xl font-semibold text-stone-950 sm:text-4xl">
          你的学习起点
        </h1>
        <Suspense fallback={<div className="min-h-80 rounded-lg border border-stone-300 bg-stone-50" />}>
          <PlacementResult />
        </Suspense>
      </main>
    </AppShell>
  );
}
