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
    <div className="flex flex-wrap gap-2" aria-label="五十音训练模式">
      {modes.map((mode) => (
        <button
          key={mode.value}
          type="button"
          className={cn(
            "min-h-11 rounded-lg border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
            value === mode.value ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-950 hover:border-red-700"
          )}
          onClick={() => onChange(mode.value)}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}
