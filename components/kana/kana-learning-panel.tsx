"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { KanaGrid } from "@/components/kana/kana-grid";
import { KanaModeTabs } from "@/components/kana/kana-mode-tabs";
import { KanaPractice } from "@/components/kana/kana-practice";
import { KanaTrainingCard } from "@/components/kana/kana-training-card";
import type { KanaItem, KanaModeProgressRecord, KanaTrainingMode, PronunciationProgressRecord } from "@/lib/learning/types";

interface KanaLearningPanelProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  initialModeProgress: KanaModeProgressRecord[];
  initialPronunciationProgress: PronunciationProgressRecord[];
}

export function KanaLearningPanel({ kanaRows, initialModeProgress, initialPronunciationProgress }: KanaLearningPanelProps) {
  const searchParams = useSearchParams();
  const allKana = useMemo(() => kanaRows.flatMap((row) => row.items), [kanaRows]);
  const initialMode = parseMode(searchParams.get("mode"));
  const [mode, setMode] = useState<KanaTrainingMode>(initialMode);
  const [selectedId, setSelectedId] = useState(allKana[0]?.id ?? "kana-a");
  const [modeProgressByKey, setModeProgressByKey] = useState(() => new Map(initialModeProgress.map((record) => [`${record.itemId}-${record.mode}`, record])));
  const [pronunciationByItemId, setPronunciationByItemId] = useState(() => new Map(initialPronunciationProgress.map((record) => [record.itemId, record])));
  const selectedIndex = Math.max(0, allKana.findIndex((item) => item.id === selectedId));
  const selectedKana = allKana[selectedIndex] ?? allKana[0];

  function selectNextKana() {
    const next = allKana[(selectedIndex + 1) % allKana.length];
    if (next) setSelectedId(next.id);
  }

  function updateModeProgress(record: KanaModeProgressRecord) {
    setModeProgressByKey((current) => {
      const next = new Map(current);
      next.set(`${record.itemId}-${record.mode}`, record);
      return next;
    });
  }

  function updatePronunciationProgress(record: PronunciationProgressRecord) {
    setPronunciationByItemId((current) => {
      const next = new Map(current);
      next.set(record.itemId, record);
      return next;
    });
  }

  return (
    <>
      <KanaModeTabs value={mode} onChange={setMode} />
      {mode === "pronunciation" ? (
        <KanaPractice
          key={`${selectedKana.id}-pronunciation`}
          allKana={allKana}
          current={selectedKana}
          currentIndex={selectedIndex}
          pronunciationProgress={pronunciationByItemId.get(selectedKana.id) ?? null}
          onNext={selectNextKana}
          onPronunciationProgress={updatePronunciationProgress}
        />
      ) : (
        <KanaTrainingCard
          key={`${selectedKana.id}-${mode}`}
          allKana={allKana}
          current={selectedKana}
          currentIndex={selectedIndex}
          mode={mode}
          progress={modeProgressByKey.get(`${selectedKana.id}-${mode}`) ?? null}
          onProgress={updateModeProgress}
          onNext={selectNextKana}
        />
      )}
      <KanaGrid
        kanaRows={kanaRows}
        selectedId={selectedKana.id}
        onSelect={setSelectedId}
        progressByKey={modeProgressByKey}
        pronunciationByItemId={pronunciationByItemId}
      />
    </>
  );
}

function parseMode(value: string | null): KanaTrainingMode {
  if (value === "listening" || value === "kana_pair" || value === "pronunciation") return value;
  return "recognition";
}
