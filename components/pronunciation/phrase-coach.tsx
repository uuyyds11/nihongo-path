"use client";

import React, { useState } from "react";
import { MoraCoach } from "@/components/pronunciation/mora-coach";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import type {
  PronunciationPhrase,
} from "@/lib/curriculum/pronunciation-coach";
import { cn } from "@/lib/utils";

const pauseLabels = {
  none: "连读",
  short: "短停顿",
  full: "完整停顿",
};

export function PhraseCoach({
  level,
  phrases,
}: {
  level: "n5" | "n4";
  phrases: PronunciationPhrase[];
}) {
  const [selectedId, setSelectedId] = useState(phrases[0]?.id ?? "");
  const selected = phrases.find((phrase) => phrase.id === selectedId) ?? phrases[0];

  if (!selected) return null;

  return (
    <section className="border-y border-stone-200 py-5" aria-labelledby="phrase-coach-title">
      <div>
        <p className="text-sm font-semibold text-red-800">逐段跟读</p>
        <h3 id="phrase-coach-title" className="mt-1 text-balance text-xl font-semibold text-stone-950">
          先读准每一段，再连成完整句子。
        </h3>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="选择跟读句段">
        {phrases.map((phrase, index) => (
          <button
            key={phrase.id}
            type="button"
            aria-pressed={phrase.id === selected.id}
            className={cn(
              "min-h-11 rounded-lg border px-4 py-2 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
              phrase.id === selected.id
                ? "border-red-700 bg-red-50 text-red-900"
                : "border-stone-300 bg-white text-stone-700 hover:border-red-600",
            )}
            onClick={() => setSelectedId(phrase.id)}
          >
            {index + 1}. {phrase.japanese}
          </button>
        ))}
      </div>

      <div className="mt-4 bg-white p-4 shadow-sm">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-2xl font-semibold text-stone-950">{selected.japanese}</strong>
              <span className="rounded-md bg-stone-100 px-2 py-1 text-xs font-semibold text-stone-600">
                {pauseLabels[selected.pauseAfter]}
              </span>
            </div>
            <p className="mt-2 text-pretty text-base text-stone-700">{selected.reading}</p>
            <p className="mt-1 text-pretty text-sm text-stone-500">{selected.romaji}</p>
            <p className="mt-3 text-pretty text-sm leading-6 text-stone-700">{selected.meaning}</p>
            {selected.pronunciationNote ? (
              <p className="mt-3 text-pretty text-sm leading-6 text-amber-950">
                <strong>读音提醒：</strong>
                {selected.pronunciationNote}
              </p>
            ) : null}
          </div>
          <N5AudioPlayer
            level={level}
            audioKey={selected.audioKey}
            label="整段示范"
            speed="phrase"
            compact
          />
        </div>
        <MoraCoach
          key={selected.id}
          morae={selected.morae}
          practiceGroups={selected.practiceGroups}
        />
      </div>
    </section>
  );
}
