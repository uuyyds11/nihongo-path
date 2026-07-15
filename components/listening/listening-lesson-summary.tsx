"use client";

import React from "react";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";

export function ListeningLessonSummary({ coach, busy, hasSessionContext, submitted, onAssess, onReview }: {
  coach: PronunciationCoachDefinition;
  busy: boolean;
  hasSessionContext: boolean;
  submitted: boolean;
  onAssess: (assessment: "steady" | "needs_practice") => void;
  onReview: () => void;
}) {
  return (
    <section aria-labelledby="lesson-summary-title" className="grid gap-6 text-center">
      <CheckCircle2 aria-hidden="true" className="mx-auto size-12 text-emerald-700" strokeWidth={1.6} />
      <div>
        <p className="text-sm font-semibold text-emerald-700">本轮训练完成</p>
        <h2 id="lesson-summary-title" className="mt-2 text-balance text-2xl font-semibold text-stone-950">现在，这段日语听起来熟悉多了</h2>
        <p className="mx-auto mt-3 max-w-[55ch] text-pretty leading-7 text-stone-600">{coach.meaning}</p>
      </div>
      {!submitted ? <div className="mx-auto grid w-full max-w-md gap-3 sm:grid-cols-2"><button type="button" disabled={busy} onClick={() => onAssess("steady")} className="min-h-12 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white disabled:opacity-60">已经比较稳</button><button type="button" disabled={busy} onClick={() => onAssess("needs_practice")} className="min-h-12 rounded-lg border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-800 disabled:opacity-60">还需要练习</button></div> : <p role="status" className="font-semibold text-emerald-700">评价已保存</p>}
      <div className="flex flex-wrap justify-center gap-3"><button type="button" onClick={onReview} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800"><RotateCcw aria-hidden="true" className="size-4" />复习四个阶段</button>{!hasSessionContext ? <Link href="/library" className="inline-flex min-h-11 items-center gap-2 px-4 text-sm font-semibold text-stone-700"><ArrowLeft aria-hidden="true" className="size-4" />返回课程库</Link> : null}</div>
    </section>
  );
}
