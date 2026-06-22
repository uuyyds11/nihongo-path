"use client";

import type { KanaTrainingMode } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

const modes: Array<{ value: KanaTrainingMode; label: string }> = [
  { value: "recognition", label: "认读" },
  { value: "listening", label: "听音" },
  { value: "kana_pair", label: "平片互认" },
  { value: "pronunciation", label: "发音" },
];

export function KanaModeTabs({ value, onChange }: { value: KanaTrainingMode; onChange: (mode: KanaTrainingMode) => void }) {
  return (
    <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-stone-100 p-1.5 ring-1 ring-black/5" aria-label="五十音训练模式">
      {modes.map((mode) => (
        <button
          key={mode.value}
          type="button"
          className={cn(
            "min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600",
            value === mode.value ? "bg-stone-950 text-white shadow-[0_10px_24px_rgba(15,23,42,0.16)]" : "text-stone-600 hover:bg-white hover:text-stone-950"
          )}
          onClick={() => onChange(mode.value)}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}
