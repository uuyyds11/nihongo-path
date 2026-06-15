import Link from "next/link";
import { Check, LockKeyhole, Route } from "lucide-react";
import type { DashboardRouteStage } from "@/lib/learning/route-progress";
import { cn } from "@/lib/utils";

const stateLabels = {
  completed: "已完成",
  current: "当前路线",
  in_progress: "学习中",
  available: "可自由选择",
  locked: "未解锁",
};

export function RouteMap({ stages }: { stages: DashboardRouteStage[] }) {
  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">通往 N1</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
          每一步，都由真实学习记录点亮。
        </h2>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stages.map((stage) => {
          const content = (
            <>
              <div className="flex items-center justify-between gap-3">
                <strong className="text-base text-stone-950">{stage.title}</strong>
                {stage.state === "completed" ? <Check className="size-4 text-emerald-700" /> : null}
                {stage.state === "locked" ? <LockKeyhole className="size-4 text-stone-400" /> : null}
                {stage.state === "current" ? <Route className="size-4 text-red-800" /> : null}
              </div>
              <span className="mt-2 block text-pretty text-sm leading-5 text-stone-600">
                {stage.description}
              </span>
              <div className="mt-4">
                <span className="text-xs font-semibold text-stone-500">
                  {stateLabels[stage.state]}
                </span>
                {stage.totalCount !== undefined ? (
                  <>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className={cn(
                          "h-full bg-red-700",
                          stage.state === "completed" && "bg-emerald-700",
                        )}
                        style={{ width: `${stage.progressPercent ?? 0}%` }}
                      />
                    </div>
                    <span className="mt-2 block text-xs tabular-nums text-stone-500">
                      {stage.completedCount}/{stage.totalCount} 项达到熟练
                    </span>
                  </>
                ) : null}
              </div>
            </>
          );
          const className = cn(
            "min-h-40 rounded-lg border bg-white p-4 transition-colors",
            stage.state === "current" && "border-red-700 ring-1 ring-red-700",
            stage.state === "completed" && "border-emerald-300",
            stage.state === "locked" && "border-stone-200 bg-stone-100/70",
            stage.href && "hover:border-red-500",
          );

          return stage.href ? (
            <Link key={stage.code} href={stage.href} className={className}>
              {content}
            </Link>
          ) : (
            <article key={stage.code} className={className}>
              {content}
            </article>
          );
        })}
      </div>
    </section>
  );
}
