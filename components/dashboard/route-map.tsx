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
    <section className="overflow-hidden rounded-[36px] bg-black/5 p-1.5 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
      <div className="rounded-[30px] bg-white p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] sm:p-7">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.72fr)_minmax(380px,1fr)] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-red-700">通往 N1</p>
          <h2 className="mt-3 max-w-xl text-balance text-3xl font-semibold leading-tight tracking-tight text-stone-950">
            路线图不用抢注意力，今天只看当前阶段。
          </h2>
          <p className="mt-4 max-w-[54ch] text-pretty text-sm leading-7 text-stone-600">
            课程会按当前路线推进。完成度、薄弱项和复习安排会自动影响每天的学习队列。
          </p>

          {currentStage ? (
            <div className="mt-7 rounded-[26px] bg-stone-100/80 p-1.5">
              <div className="rounded-[20px] bg-white p-5 ring-1 ring-black/5">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <Route aria-hidden="true" className="size-4" strokeWidth={1.8} />
                当前重点
              </div>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950">
                {currentStage.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                {currentStage.description}
              </p>
              {currentStage.totalCount !== undefined ? (
                <div className="mt-5">
                  <div className="h-2 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className="h-full rounded-full bg-red-600"
                      style={{ width: `${currentStage.progressPercent ?? 0}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm tabular-nums text-stone-500">
                    {currentStage.completedCount}/{currentStage.totalCount} 项达到熟练
                  </p>
                </div>
              ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-[30px] bg-stone-100 p-2 ring-1 ring-black/5">
          <div className="grid gap-2">
            {stages.map((stage) => {
              const content = (
                <>
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-2xl transition-colors",
                        stage.state === "completed" && "bg-emerald-50 text-emerald-700",
                        stage.state === "current" && "bg-red-600 text-white shadow-[0_10px_24px_rgba(220,38,38,0.22)]",
                        stage.state === "in_progress" && "bg-red-50 text-red-700",
                        stage.state === "available" && "bg-white text-stone-500",
                        stage.state === "locked" && "bg-white/70 text-stone-300",
                      )}
                    >
                      {stage.state === "completed" ? <Check className="size-4" /> : null}
                      {stage.state === "locked" ? <LockKeyhole className="size-4" /> : null}
                      {stage.state !== "completed" && stage.state !== "locked" ? (
                        <Route className="size-4" />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate text-base font-semibold tracking-tight text-stone-950">
                        {stage.title}
                      </strong>
                      <span className="mt-0.5 block text-sm text-stone-500">
                        {stateLabels[stage.state]}
                      </span>
                    </div>
                  </div>
                  {stage.totalCount !== undefined ? (
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-sm tabular-nums text-stone-500">
                      {stage.completedCount}/{stage.totalCount}
                    </span>
                  ) : null}
                </>
              );
              const className = cn(
                "grid min-h-16 grid-cols-[1fr_auto] items-center gap-3 rounded-[22px] bg-white px-4 py-3 transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]",
                "ring-1 ring-black/5 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]",
                stage.state === "current" && "ring-2 ring-red-200",
                stage.state === "locked" && "bg-white/55",
                stage.href && "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600",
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
      </div>
      </div>
    </section>
  );
}
