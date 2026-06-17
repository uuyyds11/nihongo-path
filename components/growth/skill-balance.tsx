import Link from "next/link";
import type { GrowthSkillSummary, GrowthStatus } from "@/lib/growth/types";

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
    <section className="grid gap-3">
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
            className="grid gap-3 rounded-lg border border-stone-300 bg-stone-50 p-4 shadow-sm md:grid-cols-[180px_1fr_auto] md:items-center"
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
              className="inline-flex min-h-10 w-fit items-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-800 transition-colors hover:border-red-300 hover:text-red-800"
            >
              去练习
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
