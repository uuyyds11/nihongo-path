"use client";

import { Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSpeechSynthesis } from "@/components/kana/use-speech-synthesis";
import type { KanaItem, KanaModeProgressRecord, KanaPracticeDirection, KanaPracticeMode } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaTrainingCardProps {
  allKana: KanaItem[];
  current: KanaItem;
  currentIndex: number;
  mode: KanaPracticeMode;
  progress: KanaModeProgressRecord | null;
  onProgress: (record: KanaModeProgressRecord) => void;
  onNext: () => void;
}

function directionFor(mode: KanaPracticeMode): KanaPracticeDirection {
  if (mode === "listening") return "audio_to_hiragana";
  if (mode === "kana_pair") return "hiragana_to_katakana";
  return "hiragana_to_romaji";
}

function promptFor(mode: KanaPracticeMode, current: KanaItem) {
  if (mode === "listening") return { label: "听音辨假名", title: "这个读音是哪一个假名？", display: "♪" };
  if (mode === "kana_pair") return { label: "平片互认", title: "这个平假名对应哪个片假名？", display: current.hiragana };
  return { label: "认读", title: "这个假名怎么读？", display: current.hiragana };
}

export function KanaTrainingCard({ allKana, current, currentIndex, mode, progress, onProgress, onNext }: KanaTrainingCardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const speech = useSpeechSynthesis();
  const prompt = promptFor(mode, current);
  const answer = mode === "kana_pair" ? current.katakana : mode === "listening" ? current.hiragana : current.romaji;
  const options = useMemo(() => {
    const rotated = [...allKana.slice(currentIndex + 1), ...allKana.slice(0, currentIndex + 1)].filter((item) => item.id !== current.id);
    const distractors = rotated.slice(0, 3).map((item) => mode === "kana_pair" ? item.katakana : mode === "listening" ? item.hiragana : item.romaji);
    return [...new Set([...distractors, answer])].sort();
  }, [allKana, answer, current.id, currentIndex, mode]);

  async function submit(option: string) {
    setSelected(option);
    const isCorrect = option === answer;
    const response = await fetch("/api/practice/kana-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, mode, direction: directionFor(mode), isCorrect }),
    });
    const result = await response.json() as { progress?: KanaModeProgressRecord; error?: string };
    if (!response.ok || !result.progress) {
      setMessage(result.error ?? "训练结果保存失败。");
      return;
    }
    onProgress(result.progress);
    setMessage(isCorrect ? "答对了。" : `还差一点。正确答案是：${answer}。`);
  }

  return (
    <section className="grid gap-5 rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">{prompt.label} · {current.row}</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">{prompt.title}</h2>
      </div>

      <div className="grid min-h-56 place-items-center rounded-lg border border-stone-200 bg-white p-6 text-stone-950">
        <div className="text-center">
          <strong className="block text-8xl font-semibold">{prompt.display}</strong>
          {mode === "listening" ? (
            <button
              type="button"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => speech.speak(current)}
            >
              <Volume2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {speech.isSpeaking ? "播放中" : "播放标准音"}
            </button>
          ) : (
            <span className="mt-3 block text-base font-semibold text-stone-500">{mode === "kana_pair" ? "选择片假名" : "选择 romaji"}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={cn(
              "min-h-12 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
              selected === option && "border-red-700 ring-1 ring-red-700"
            )}
            onClick={() => void submit(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {message ? (
        <p className={cn("text-pretty text-sm font-semibold", selected === answer ? "text-green-700" : "text-red-800")}>{message}</p>
      ) : (
        <p className="text-pretty text-sm text-stone-600">{current.hint}</p>
      )}
      {speech.message ? <p className="rounded-lg border border-stone-200 bg-white p-3 text-sm text-stone-600">{speech.message.text}</p> : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500">当前状态：{progress?.status ?? "new"}</p>
        <button
          type="button"
          className="inline-flex min-h-11 rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          onClick={() => {
            setSelected(null);
            setMessage(null);
            onNext();
          }}
        >
          下一个假名
        </button>
      </div>
    </section>
  );
}
