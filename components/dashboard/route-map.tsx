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
  const currentStage =
    stages.find((stage) => stage.state === "current") ??
    stages.find((stage) => stage.state === "in_progress") ??
    stages[0];

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.75fr)_minmax(360px,1fr)] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-red-800">通往 N1</p>
          <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
            路线图保留在这里，今天只需要跟着当前阶段走。
          </h2>
          {currentStage ? (
            <div className="mt-5 rounded-lg border border-red-200 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                <Route aria-hidden="true" className="size-4" strokeWidth={1.8} />
                当前重点
              </div>
              <h3 className="mt-2 text-xl font-semibold text-stone-950">
                {currentStage.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                {currentStage.description}
              </p>
              {currentStage.totalCount !== undefined ? (
                <div className="mt-4">
                  <div className="h-2 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className="h-full rounded-full bg-red-700"
                      style={{ width: `${currentStage.progressPercent ?? 0}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm tabular-nums text-stone-500">
                    {currentStage.completedCount}/{currentStage.totalCount} 项达到熟练
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="grid gap-2">
          {stages.map((stage) => {
            const content = (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      stage.state === "completed" && "bg-emerald-50 text-emerald-700",
                      stage.state === "current" && "bg-red-700 text-white",
                      stage.state === "in_progress" && "bg-red-50 text-red-800",
                      stage.state === "available" && "bg-stone-100 text-stone-700",
                      stage.state === "locked" && "bg-stone-100 text-stone-400",
                    )}
                  >
                    {stage.state === "completed" ? <Check className="size-4" /> : null}
                    {stage.state === "locked" ? <LockKeyhole className="size-4" /> : null}
                    {stage.state !== "completed" && stage.state !== "locked" ? (
                      <Route className="size-4" />
                    ) : null}
                  </span>
                  <div className="min-w-0">
                    <strong className="block truncate text-sm text-stone-950">
                      {stage.title}
                    </strong>
                    <span className="mt-0.5 block text-xs text-stone-500">
                      {stateLabels[stage.state]}
                    </span>
                  </div>
                </div>
                {stage.totalCount !== undefined ? (
                  <span className="text-xs tabular-nums text-stone-500">
                    {stage.completedCount}/{stage.totalCount}
                  </span>
                ) : null}
              </>
            );
            const className = cn(
              "grid min-h-14 grid-cols-[1fr_auto] items-center gap-3 rounded-lg border bg-white px-3 py-2 transition-colors",
              stage.state === "current" && "border-red-300 ring-1 ring-red-200",
              stage.state === "completed" && "border-emerald-200",
              stage.state === "locked" && "border-stone-200 bg-stone-100/70",
              stage.href && "hover:border-red-300",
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
      </div>
    </section>
  );
}
