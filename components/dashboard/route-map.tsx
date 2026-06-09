import type { LearningStage } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

export function RouteMap({ stages, currentCode }: { stages: LearningStage[]; currentCode: string }) {
  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">通往 N1</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">看得见的路线，每天推进一点。</h2>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        {stages.map((stage) => (
          <article
            key={stage.code}
            className={cn(
              "min-h-32 rounded-lg border bg-white p-4",
              stage.code === currentCode ? "border-red-700 ring-1 ring-red-700" : "border-stone-200"
            )}
          >
            <strong className="block text-lg text-stone-950">{stage.title}</strong>
            <span className="mt-2 block text-pretty text-sm leading-6 text-stone-600">{stage.description}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
