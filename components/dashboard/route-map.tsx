import Link from "next/link";
import { Check, LockKeyhole, Route } from "lucide-react";
import type { DashboardRouteStage } from "@/lib/learning/route-progress";
import { cn } from "@/lib/utils";

const stateLabels = {
  completed: "已完成",
  current: "当前路线",
  in_progress: "学习中",
  locked: "未解锁",
};

export function RouteMap({ stages }: { stages: DashboardRouteStage[] }) {
  return (
    <section className="rounded-lg border border-[#d8ddd4] bg-[#fbfcf8] p-5 shadow-[0_1px_2px_rgb(29_36_32_/_0.05)] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#243d66]">学习路线</p>
          <h2 className="mt-2 text-balance text-2xl font-semibold text-[#1d2420]">
            从五十音到 JLPT N1，每一步由真实记录点亮。
          </h2>
        </div>
        <span className="text-sm text-[#66716a]">当前阶段会优先出现在每日任务里</span>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {stages.map((stage) => {
          const Icon = stage.state === "completed" ? Check : stage.state === "locked" ? LockKeyhole : Route;
          const content = (
            <>
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg border",
                    stage.state === "completed" && "border-[#9fc8ad] bg-[#edf7f0] text-[#21643a]",
                    stage.state === "current" && "border-[#9fb0ce] bg-[#eef3fb] text-[#243d66]",
                    stage.state === "in_progress" && "border-[#c9d3bf] bg-[#f3f6ee] text-[#59645d]",
                    stage.state === "locked" && "border-[#d8ddd4] bg-[#f1f3ef] text-[#8a928c]",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-base text-[#1d2420]">{stage.title}</strong>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        stage.state === "completed" && "bg-[#edf7f0] text-[#21643a]",
                        stage.state === "current" && "bg-[#eef3fb] text-[#243d66]",
                        stage.state === "in_progress" && "bg-[#f3f6ee] text-[#59645d]",
                        stage.state === "locked" && "bg-[#f1f3ef] text-[#7a847d]",
                      )}
                    >
                      {stateLabels[stage.state]}
                    </span>
                  </span>
                  <span className="mt-2 block text-pretty text-sm leading-5 text-[#66716a]">
                    {stage.description}
                  </span>
                </span>
              </div>

              <div className="mt-5">
                {stage.totalCount !== undefined ? (
                  <>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#e3e7df]">
                      <div
                        className={cn(
                          "h-full bg-[#243d66]",
                          stage.state === "completed" && "bg-[#2f7a49]",
                          stage.state === "locked" && "bg-[#c8cec6]",
                        )}
                        style={{ width: `${stage.progressPercent ?? 0}%` }}
                      />
                    </div>
                    <span className="mt-2 block text-xs tabular-nums text-[#7a847d]">
                      {stage.completedCount}/{stage.totalCount} 项达到熟练
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#7a847d]">完成前置阶段后解锁</span>
                )}
              </div>
            </>
          );
          const className = cn(
            "min-h-40 rounded-lg border bg-white p-4 transition-colors",
            stage.state === "current" && "border-[#8fa4c8] ring-1 ring-[#8fa4c8]",
            stage.state === "completed" && "border-[#b7d8c1]",
            stage.state === "in_progress" && "border-[#d8ddd4]",
            stage.state === "locked" && "border-[#e3e7df] bg-[#f3f5f1]",
            stage.href &&
              "hover:border-[#9fb0ce] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66]",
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
