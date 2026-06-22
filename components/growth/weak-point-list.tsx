import Link from "next/link";
import type { GrowthWeakPoint } from "@/lib/growth/types";
import { PremiumSurface } from "@/components/ui/premium-page";

const severityClass: Record<GrowthWeakPoint["severity"], string> = {
  high: "bg-red-700 text-white",
  medium: "bg-amber-100 text-amber-900",
  low: "bg-stone-200 text-stone-700",
};

const severityLabel: Record<GrowthWeakPoint["severity"], string> = {
  high: "优先",
  medium: "关注",
  low: "补充",
};

export function WeakPointList({ weakPoints }: { weakPoints: GrowthWeakPoint[] }) {
  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-red-800">薄弱点</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">
          系统建议下一轮重点看这里。
        </h2>
      </div>
      {weakPoints.length === 0 ? (
        <div className="rounded-[22px] bg-stone-50 p-5 text-stone-700 ring-1 ring-black/5">
          暂时没有明显薄弱点，今天可以按计划继续推进新内容。
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {weakPoints.map((point) => (
            <article
              key={point.id}
              className="grid gap-3 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-stone-950">{point.label}</h3>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${severityClass[point.severity]}`}
                >
                  {severityLabel[point.severity]}
                </span>
              </div>
              <p className="text-sm leading-6 text-stone-600">{point.reason}</p>
              <Link
                href={point.href}
                className="inline-flex min-h-10 w-fit items-center rounded-full bg-white px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 transition hover:bg-stone-100 hover:text-red-800"
              >
                去处理
              </Link>
            </article>
          ))}
        </div>
      )}
      </div>
    </PremiumSurface>
  );
}
