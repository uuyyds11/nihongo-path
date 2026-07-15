"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";
import { cn } from "@/lib/utils";

export function IntensiveListeningStage({
  coach,
  selectedIndex,
  heardPhraseIds,
  bypassedAudioIds,
  busy,
  onSelect,
  onAudioCompleted,
  onBypass,
}: {
  coach: PronunciationCoachDefinition;
  selectedIndex: number;
  heardPhraseIds: string[];
  bypassedAudioIds: string[];
  busy: boolean;
  onSelect: (phraseId: string) => void;
  onAudioCompleted: (phraseId: string) => void;
  onBypass: (phraseId: string) => void;
}) {
  const phrase = coach.phrases[selectedIndex] ?? coach.phrases[0];
  const [failedIds, setFailedIds] = useState<string[]>([]);
  if (!phrase) return null;
  const completed = new Set([...heardPhraseIds, ...bypassedAudioIds]);

  return (
    <section aria-labelledby="intensive-listening-title" className="grid gap-5">
      <div>
        <p className="text-sm font-semibold text-red-800">阶段 2 · 精听</p>
        <h2 id="intensive-listening-title" className="mt-2 text-balance text-2xl font-semibold text-stone-950">逐句听清内容</h2>
        <p lang="ja" className="mt-4 text-2xl font-semibold leading-relaxed text-stone-950">{coach.sentence}</p>
        <p lang="ja" className="mt-1 text-pretty text-stone-600">{coach.reading}</p>
        <p className="mt-2 text-pretty text-stone-700">{coach.meaning}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="选择精听短句">
        {coach.phrases.map((item, index) => (
          <button key={item.id} type="button" disabled={busy} aria-pressed={item.id === phrase.id} onClick={() => onSelect(item.id)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700", item.id === phrase.id ? "border-red-700 bg-red-50 text-red-900" : "border-stone-300 bg-white text-stone-700")}>
            {completed.has(item.id) ? <Check aria-hidden="true" className="size-4 text-emerald-700" /> : null}
            {index + 1}. {item.japanese}
          </button>
        ))}
      </div>

      <div className="border-y border-stone-200 py-5">
        <p lang="ja" className="text-xl font-semibold text-stone-950">{phrase.japanese}</p>
        <p className="mt-1 text-stone-600">{phrase.reading} · {phrase.romaji}</p>
        <p className="mt-2 text-sm text-stone-700">{phrase.meaning}</p>
        <div className="mt-4">
          <N5AudioPlayer level="n5" audioKey={phrase.audioKey} label="短句示范" speed="phrase" compact onEnded={() => onAudioCompleted(phrase.id)} onError={() => setFailedIds((current) => [...new Set([...current, phrase.id])])} />
        </div>
        {failedIds.includes(phrase.id) ? <button type="button" disabled={busy} className="mt-3 min-h-11 text-sm font-semibold text-red-800 underline underline-offset-4" onClick={() => onBypass(phrase.id)}>重试后仍无法播放，跳过这句音频</button> : null}
      </div>
    </section>
  );
}
