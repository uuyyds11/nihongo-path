import Link from "next/link";
import type { GrowthSkillSummary, GrowthStatus } from "@/lib/growth/types";

const statusLabel: Record<GrowthStatus, string> = {
  strong: "强",
  steady: "稳定",
  attention: "需关注",
  empty: "暂无记录",
};

const statusClass: Record<GrowthStatus, string> = {
  strong: "border-emerald-200 bg-emerald-50 text-emerald-800",
  steady: "border-stone-300 bg-white text-stone-700",
  attention: "border-amber-200 bg-amber-50 text-amber-800",
  empty: "border-stone-200 bg-stone-100 text-stone-500",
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
      <div className="grid gap-3 lg:grid-cols-5">
        {skills.map((skill) => (
          <article
            key={skill.skill}
            className="grid content-between gap-4 rounded-lg border border-stone-300 bg-stone-50 p-4 shadow-sm"
          >
            <div className="grid gap-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-stone-950">{skill.label}</h3>
                <span
                  className={`rounded-full border px-2 py-1 text-xs font-semibold ${statusClass[skill.status]}`}
                >
                  {statusLabel[skill.status]}
                </span>
              </div>
              <strong className="text-3xl font-semibold tabular-nums text-stone-950">
                {skill.evidenceCount}
              </strong>
              <p className="text-sm leading-6 text-stone-600">{skill.detail}</p>
              <p className="text-sm leading-6 text-stone-700">{skill.suggestion}</p>
            </div>
            <Link
              href={skill.href}
              className="inline-flex min-h-10 w-fit items-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-800 hover:border-red-300 hover:text-red-800"
            >
              去练习
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
