"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import React, { useState } from "react";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import { PhraseCoach } from "@/components/pronunciation/phrase-coach";
import { RecordingComparison } from "@/components/pronunciation/recording-comparison";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";

export type PronunciationAssessment = "steady" | "needs_practice";

export function PronunciationCoach({
  coach,
  disabled = false,
  onAssess,
}: {
  coach: PronunciationCoachDefinition;
  disabled?: boolean;
  onAssess?: (assessment: PronunciationAssessment) => void | Promise<void>;
}) {
  const [localAssessment, setLocalAssessment] = useState<PronunciationAssessment | null>(null);

  async function assess(value: PronunciationAssessment) {
    setLocalAssessment(value);
    await onAssess?.(value);
  }

  return (
    <section className="grid gap-6" aria-label="日语发音教练">
      <div>
        <p className="text-sm font-semibold text-red-800">发音教练</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
          先听懂节奏，再开口跟读。
        </h2>
        <p className="mt-3 text-pretty text-lg font-medium leading-8 text-stone-950">
          {coach.sentence}
        </p>
        <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">{coach.reading}</p>
        <p className="mt-2 text-pretty text-sm leading-6 text-stone-700">{coach.meaning}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="border border-stone-200 bg-white p-4">
          <N5AudioPlayer
            level={coach.level}
            audioKey={coach.normalAudioKey}
            label="正常速度"
            speed="normal"
          />
        </div>
        <div className="border border-stone-200 bg-white p-4">
          <N5AudioPlayer
            level={coach.level}
            audioKey={coach.slowAudioKey}
            label="慢速练习"
            speed="slow"
          />
        </div>
      </div>

      <div className="grid gap-3">
        <p className="text-pretty text-sm leading-6 text-stone-700">
          <strong className="text-stone-950">节奏：</strong>
          {coach.rhythmNote}
        </p>
        <ul className="grid gap-2" aria-label="常见发音错误">
          {coach.warnings.map((warning) => (
            <li
              key={warning}
              className="border-l-2 border-amber-500 pl-3 text-pretty text-sm leading-6 text-amber-950"
            >
              {warning}
            </li>
          ))}
        </ul>
      </div>

      <PhraseCoach level={coach.level} phrases={coach.phrases} />
      <RecordingComparison level={coach.level} normalAudioKey={coach.normalAudioKey} />

      <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 pt-5">
        <button
          type="button"
          disabled={disabled}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => void assess("steady")}
        >
          <CheckCircle2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
          我读稳了
        </button>
        <button
          type="button"
          disabled={disabled}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-800 hover:border-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => void assess("needs_practice")}
        >
          <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
          还要练
        </button>
        {localAssessment ? (
          <p className="text-pretty text-sm font-medium text-stone-600" role="status">
            {localAssessment === "steady"
              ? "已记录：这次读得比较稳。"
              : "已记录：稍后继续练这一句。"}
          </p>
        ) : null}
      </div>
    </section>
  );
}
