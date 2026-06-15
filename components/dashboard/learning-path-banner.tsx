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
    <section className="flex flex-col gap-4 border-y border-stone-300 bg-stone-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Route aria-hidden="true" className="mt-0.5 size-5 text-red-800" />
        <div>
          <p className="text-sm font-semibold text-stone-950">
            当前学习 {labels[preference.currentLevel]}
          </p>
          <p className="mt-1 text-pretty text-sm text-stone-600">
            {pendingCount > 0
              ? `${pendingCount} 个较早主题会通过少量抽查逐步确认。`
              : "当前没有待确认的基础主题。"}
          </p>
        </div>
      </div>
      <Link
        href="/settings/learning-path"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-800"
      >
        调整路线
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
