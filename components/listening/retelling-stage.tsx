"use client";

import React from "react";
import { Check, Eye } from "lucide-react";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";

export function RetellingStage({ coach, originalRevealed, retellingCompleted, busy, onReveal, onRetellingCompleted }: {
  coach: PronunciationCoachDefinition;
  originalRevealed: boolean;
  retellingCompleted: boolean;
  busy: boolean;
  onReveal: () => void;
  onRetellingCompleted: () => void;
}) {
  return (
    <section aria-labelledby="retelling-title" className="grid gap-6">
      <div>
        <p className="text-sm font-semibold text-red-800">阶段 4 · 复述</p>
        <h2 id="retelling-title" className="mt-2 text-balance text-2xl font-semibold text-stone-950">离开原文说出来</h2>
        <p className="mt-2 text-pretty leading-7 text-stone-600">根据中文意思和场景提示，用日语完整复述。</p>
      </div>
      <div className="border-y border-stone-200 py-6">
        <p className="text-sm font-semibold text-stone-500">场景意思</p>
        <p className="mt-2 text-pretty text-xl font-semibold leading-8 text-stone-950">{coach.meaning}</p>
        <p className="mt-4 text-pretty text-sm text-stone-600">先回想开头，再按原来的停顿说完整句。</p>
        {originalRevealed ? <div className="mt-5 border-l-2 border-red-700 pl-4"><p lang="ja" className="text-xl font-semibold leading-relaxed text-stone-950">{coach.sentence}</p><p lang="ja" className="mt-1 text-stone-600">{coach.reading}</p></div> : <button type="button" disabled={busy} onClick={onReveal} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800"><Eye aria-hidden="true" className="size-4" />查看原句提示</button>}
      </div>
      <button type="button" disabled={busy || retellingCompleted} onClick={onRetellingCompleted} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"><Check aria-hidden="true" className="size-4" />{retellingCompleted ? "已完成复述" : "我已完成复述"}</button>
    </section>
  );
}
