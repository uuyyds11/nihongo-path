"use client";

import React from "react";
import { Check } from "lucide-react";
import { MoraCoach } from "@/components/pronunciation/mora-coach";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import { RecordingComparison } from "@/components/pronunciation/recording-comparison";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";
import { cn } from "@/lib/utils";

export function ShadowingStage({ coach, selectedIndex, shadowedPhraseIds, busy, onSelect, onShadowed }: {
  coach: PronunciationCoachDefinition;
  selectedIndex: number;
  shadowedPhraseIds: string[];
  busy: boolean;
  onSelect: (phraseId: string) => void;
  onShadowed: (phraseId: string) => void;
}) {
  const phrase = coach.phrases[selectedIndex] ?? coach.phrases[0];
  if (!phrase) return null;

  return (
    <section aria-labelledby="shadowing-title" className="grid gap-5">
      <div>
        <p className="text-sm font-semibold text-red-800">阶段 3 · 跟读</p>
        <h2 id="shadowing-title" className="mt-2 text-balance text-2xl font-semibold text-stone-950">听一句，跟一句</h2>
        <p className="mt-2 text-pretty leading-7 text-stone-600">录音是可选的；没有麦克风也可以正常完成。</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="选择跟读短句">
        {coach.phrases.map((item, index) => <button key={item.id} type="button" disabled={busy} aria-pressed={item.id === phrase.id} onClick={() => onSelect(item.id)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold", item.id === phrase.id ? "border-red-700 bg-red-50 text-red-900" : "border-stone-300 bg-white text-stone-700")}>{shadowedPhraseIds.includes(item.id) ? <Check aria-hidden="true" className="size-4 text-emerald-700" /> : null}{index + 1}. {item.japanese}</button>)}
      </div>
      <div className="border-y border-stone-200 py-5">
        <p lang="ja" className="text-2xl font-semibold leading-relaxed text-stone-950">{phrase.japanese}</p>
        <p className="mt-1 text-stone-600">{phrase.reading} · {phrase.romaji}</p>
        <p className="mt-2 text-sm text-stone-700">{phrase.meaning}</p>
        {phrase.pronunciationNote ? <p className="mt-3 text-pretty text-sm text-amber-900">发音提醒：{phrase.pronunciationNote}</p> : null}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <N5AudioPlayer level="n5" audioKey={phrase.audioKey} label="正常跟读" speed="phrase" compact />
          <N5AudioPlayer level="n5" audioKey={phrase.audioKey} label="慢速拆读" speed="slow" compact />
        </div>
        <MoraCoach key={phrase.id} morae={phrase.morae} practiceGroups={phrase.practiceGroups} />
        <button type="button" disabled={busy || shadowedPhraseIds.includes(phrase.id)} onClick={() => onShadowed(phrase.id)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"><Check aria-hidden="true" className="size-4" />{shadowedPhraseIds.includes(phrase.id) ? "已完成这句" : "这句已跟读"}</button>
      </div>
      <RecordingComparison level="n5" normalAudioKey={phrase.audioKey} />
      {coach.warnings.length ? <div className="border-l-2 border-amber-500 pl-4"><p className="text-sm font-semibold text-stone-950">容易读错</p>{coach.warnings.map((warning) => <p key={warning} className="mt-1 text-pretty text-sm text-stone-600">{warning}</p>)}</div> : null}
    </section>
  );
}
