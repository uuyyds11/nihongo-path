import { ArrowRight, Route } from "lucide-react";
import Link from "next/link";
import type { UserLearningPreference } from "@/lib/placement/types";

const labels = {
  kana: "五十音",
  n5: "JLPT N5",
  n4: "JLPT N4",
  n3: "JLPT N3",
  n2: "JLPT N2",
  n1: "JLPT N1",
};

export function LearningPathBanner({
  preference,
  pendingCount,
}: {
  preference: UserLearningPreference | null;
  pendingCount: number;
}) {
  if (!preference) return null;

  return (
    <section className="rounded-[26px] bg-white p-4 shadow-[0_16px_45px_rgba(15,23,42,0.045)] ring-1 ring-black/5 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-stone-950 text-white">
            <Route aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </span>
          <div>
            <p className="text-sm font-semibold text-stone-950">
              当前学习 {labels[preference.currentLevel]}
            </p>
            <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
              {pendingCount > 0
                ? `${pendingCount} 个较早主题会通过少量抽查逐步确认。`
                : "当前没有待确认的基础主题。"}
            </p>
          </div>
        </div>
        <Link
          href="/settings/learning-path"
          className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
        >
          调整路线
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
