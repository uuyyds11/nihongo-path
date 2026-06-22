"use client";

import type { KanaItem } from "@/lib/learning/types";
import type { KanaModeProgressRecord, PronunciationProgressRecord } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaGridProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  selectedId: string;
  onSelect: (itemId: string) => void;
  progressByKey: Map<string, KanaModeProgressRecord>;
  pronunciationByItemId: Map<string, PronunciationProgressRecord>;
}

export function KanaGrid({ kanaRows, selectedId, onSelect, progressByKey, pronunciationByItemId }: KanaGridProps) {
  return (
    <section className="rounded-[30px] bg-white p-5 shadow-[0_20px_55px_rgba(15,23,42,0.065)] ring-1 ring-black/5 sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">五十音表</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">平假名和片假名并排记忆。</h2>
      </div>
      <div className="mt-5 grid gap-5">
        {kanaRows.map((row) => (
          <div key={row.name} className="grid gap-3 md:grid-cols-[80px_minmax(0,1fr)]">
            <h3 className="text-lg font-semibold text-stone-950">{row.name}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {row.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "min-h-28 rounded-lg border border-stone-200 bg-white p-3 text-center hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
                    selectedId === item.id && "border-red-700 ring-1 ring-red-700"
                  )}
                  onClick={() => onSelect(item.id)}
                >
                  <strong className="block text-4xl font-semibold text-stone-950">{item.hiragana}</strong>
                  <span className="mt-1 block text-2xl text-stone-700">{item.katakana}</span>
                  <small className="mt-2 block text-sm text-stone-500">{item.romaji}</small>
                  <span className="mt-2 block text-xs font-semibold text-stone-500">
                    {progressByKey.get(`${item.id}-recognition`)?.status ?? "new"} / {pronunciationByItemId.get(item.id)?.status === "needs_practice" ? "发音不稳" : "发音"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
