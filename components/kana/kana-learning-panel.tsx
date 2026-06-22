"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { KanaGrid } from "@/components/kana/kana-grid";
import { KanaModeTabs } from "@/components/kana/kana-mode-tabs";
import { KanaPractice } from "@/components/kana/kana-practice";
import { KanaTrainingCard } from "@/components/kana/kana-training-card";
import type {
  KanaItem,
  KanaModeProgressRecord,
  KanaTrainingMode,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

interface KanaLearningPanelProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  initialModeProgress: KanaModeProgressRecord[];
  initialPronunciationProgress: PronunciationProgressRecord[];
}

const modeCopy: Record<KanaTrainingMode, { title: string; description: string }> = {
  recognition: {
    title: "当前：认读训练",
    description: "看到平假名，快速说出 romaji。先把视觉和读音连起来。",
  },
  listening: {
    title: "当前：听音辨假名",
    description: "先听标准音，再选择对应假名。播放失败时也可以看提示手动跟读。",
  },
  kana_pair: {
    title: "当前：平片互认",
    description: "把平假名和片假名成对记忆，后面遇到外来语会更轻松。",
  },
  pronunciation: {
    title: "当前：发音跟读",
    description: "看口型、听标准音、录自己的读音，再标记是否读稳。",
  },
};

export function KanaLearningPanel({
  kanaRows,
  initialModeProgress,
  initialPronunciationProgress,
}: KanaLearningPanelProps) {
  const searchParams = useSearchParams();
  const allKana = useMemo(() => kanaRows.flatMap((row) => row.items), [kanaRows]);
  const initialMode = parseMode(searchParams.get("mode"));
  const [mode, setMode] = useState<KanaTrainingMode>(initialMode);
  const [selectedId, setSelectedId] = useState(allKana[0]?.id ?? "kana-a");
  const [modeProgressByKey, setModeProgressByKey] = useState(
    () => new Map(initialModeProgress.map((record) => [`${record.itemId}-${record.mode}`, record])),
  );
  const [pronunciationByItemId, setPronunciationByItemId] = useState(
    () => new Map(initialPronunciationProgress.map((record) => [record.itemId, record])),
  );
  const selectedIndex = Math.max(0, allKana.findIndex((item) => item.id === selectedId));
  const selectedKana = allKana[selectedIndex] ?? allKana[0];
  const studiedModeCount = modeProgressByKey.size;
  const weakPronunciationCount = Array.from(pronunciationByItemId.values()).filter(
    (record) => record.status === "needs_practice",
  ).length;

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
    <div className="grid gap-5">
      <section className="rounded-[28px] bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)] ring-1 ring-black/5">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="text-xl font-semibold text-stone-950">{modeCopy[mode].title}</h2>
            <p className="mt-1 max-w-[66ch] text-pretty text-sm leading-6 text-stone-600">
              {modeCopy[mode].description}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:min-w-80">
            <div className="rounded-[20px] bg-stone-50 p-3 ring-1 ring-black/5">
              <dt className="text-xs font-semibold text-stone-500">已练记录</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-stone-950">
                {studiedModeCount}
              </dd>
            </div>
            <div className="rounded-[20px] bg-stone-50 p-3 ring-1 ring-black/5">
              <dt className="text-xs font-semibold text-stone-500">发音待加强</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-stone-950">
                {weakPronunciationCount}
              </dd>
            </div>
          </dl>
        </div>
        <div className="mt-4">
          <KanaModeTabs value={mode} onChange={setMode} />
        </div>
      </section>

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
    </div>
  );
}

function parseMode(value: string | null): KanaTrainingMode {
  if (value === "listening" || value === "kana_pair" || value === "pronunciation") return value;
  return "recognition";
}
