import Link from "next/link";
import type { GrowthSkillSummary, GrowthStatus } from "@/lib/growth/types";
import { PremiumSurface } from "@/components/ui/premium-page";

const statusLabel: Record<GrowthStatus, string> = {
  strong: "强",
  steady: "稳定",
  attention: "需关注",
  empty: "暂无记录",
};

const statusClass: Record<GrowthStatus, string> = {
  strong: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  steady: "bg-white text-stone-700 ring-stone-200",
  attention: "bg-amber-50 text-amber-900 ring-amber-200",
  empty: "bg-stone-100 text-stone-500 ring-stone-200",
};

export function SkillBalance({ skills }: { skills: GrowthSkillSummary[] }) {
  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-red-800">能力平衡</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">
          看看这一周主要练到了哪里。
        </h2>
      </div>
      <div className="grid gap-2">
        {skills.map((skill) => (
          <article
            key={skill.skill}
            className="grid gap-3 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5 transition hover:bg-white hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] md:grid-cols-[180px_1fr_auto] md:items-center"
          >
            <div className="flex items-center gap-3">
              <strong className="min-w-0 flex-1 text-stone-950">{skill.label}</strong>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ${statusClass[skill.status]}`}
              >
                {statusLabel[skill.status]}
              </span>
            </div>
            <div className="grid gap-1">
              <p className="text-sm leading-6 text-stone-700">{skill.detail}</p>
              <p className="text-sm leading-6 text-stone-500">{skill.suggestion}</p>
            </div>
            <Link
              href={skill.href}
              className="inline-flex min-h-10 w-fit items-center rounded-full bg-white px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 transition hover:bg-stone-100 hover:text-red-800"
            >
              去练习
            </Link>
          </article>
        ))}
      </div>
      </div>
    </PremiumSurface>
  );
}
