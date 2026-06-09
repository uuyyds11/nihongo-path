"use client";

import { CheckCircle2, Mic, RotateCcw, Square, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { usePronunciationRecorder } from "@/components/kana/use-pronunciation-recorder";
import { useSpeechSynthesis } from "@/components/kana/use-speech-synthesis";
import type { KanaItem, PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaPracticeProps {
  allKana: KanaItem[];
  current: KanaItem;
  currentIndex: number;
  pronunciationProgress: PronunciationProgressRecord | null;
  onNext: () => void;
  onPronunciationProgress: (record: PronunciationProgressRecord) => void;
}

export function KanaPractice({
  allKana,
  current,
  currentIndex,
  pronunciationProgress,
  onNext,
  onPronunciationProgress,
}: KanaPracticeProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const speech = useSpeechSynthesis();
  const recorder = usePronunciationRecorder();
  const options = useMemo(() => {
    const rotated = [...allKana.slice(currentIndex + 1), ...allKana.slice(0, currentIndex + 1)];
    return [...new Set([...rotated.filter((item) => item.id !== current.id).slice(0, 3).map((item) => item.romaji), current.romaji])].sort();
  }, [allKana, current, currentIndex]);
  const answered = selected !== null;
  const isCorrect = selected === current.romaji;

  async function answer(option: string) {
    setSelected(option);
    await fetch("/api/practice/kana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, isCorrect: option === current.romaji }),
    });
  }

  async function savePronunciation(rating: PronunciationStatus) {
    setSaveError(null);
    setSaveMessage(null);
    const response = await fetch("/api/practice/pronunciation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, rating }),
    });
    const result = await response.json() as { record?: PronunciationProgressRecord; error?: string };
    if (!response.ok || !result.record) {
      setSaveError(result.error ?? "发音自评保存失败。");
      return;
    }
    onPronunciationProgress(result.record);
    setSaveMessage(rating === "steady" ? "已保存：我读稳了。" : "已保存：还不稳，稍后复习。");
  }

  return (
    <section className="grid gap-5 rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">练习 · {current.row}</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">这个假名怎么读？</h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
        <div className="grid gap-4">
          <div className="grid min-h-56 place-items-center rounded-lg border border-stone-200 bg-white p-6 text-stone-950">
            <div className="text-center">
              <strong className="block text-8xl font-semibold">{current.hiragana}</strong>
              <span className="mt-2 block text-4xl text-stone-700">{current.katakana}</span>
              <span className="mt-3 block text-base font-semibold text-stone-500">romaji: {current.romaji}</span>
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
                onClick={() => void answer(option)}
              >
                {option}
              </button>
            ))}
          </div>

          {answered ? (
            <p className={cn("text-pretty text-sm font-semibold", isCorrect ? "text-green-700" : "text-red-800")}>
              {isCorrect ? "答对了。" : `还差一点。正确答案是：${current.romaji}。`}
            </p>
          ) : (
            <p className="text-pretty text-sm text-stone-600">{current.hint}</p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => speech.speak(current)}
            >
              <Volume2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {speech.isSpeaking ? "播放中" : "播放标准音"}
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => recorder.isRecording ? recorder.stopRecording() : void recorder.startRecording()}
            >
              {recorder.isRecording ? <Square aria-hidden="true" className="size-4" strokeWidth={1.8} /> : <Mic aria-hidden="true" className="size-4" strokeWidth={1.8} />}
              {recorder.isRecording ? "停止录音" : "开始录音"}
            </button>
            {recorder.audioUrl ? (
              <div className="grid gap-1">
                <span className="text-xs font-semibold text-stone-500">回放我的读音</span>
                <audio className="h-11 max-w-72" controls src={recorder.audioUrl} />
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => void savePronunciation("steady")}
            >
              <CheckCircle2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              我读稳了
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => void savePronunciation("needs_practice")}
            >
              <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
              还不稳
            </button>
          </div>

          <button
            type="button"
            className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            onClick={() => {
              setSelected(null);
              recorder.clearRecording();
              setSaveMessage(null);
              setSaveError(null);
              onNext();
            }}
          >
            下一个假名
          </button>
        </div>

        <aside className="grid content-start gap-4 rounded-lg border border-stone-200 bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-red-800">发音提示</p>
            <h3 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
              {current.hiragana} / {current.katakana} · {current.romaji}
            </h3>
          </div>
          <p className="text-pretty text-sm leading-6 text-stone-600">{current.pronunciationHint}</p>
          <p className="text-pretty text-sm leading-6 text-stone-600"><strong className="text-stone-950">口型：</strong>{current.mouthShape}</p>
          <p className="text-pretty text-sm leading-6 text-stone-600"><strong className="text-stone-950">常见错误：</strong>{current.commonMistake}</p>
          <p className="text-sm text-stone-500">声音类型：{current.soundType}</p>
          {pronunciationProgress?.status === "needs_practice" ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">上次发音还不稳，建议再跟读一次。</p>
          ) : null}
          {speech.message ? (
            <p className={cn("rounded-lg border p-3 text-sm", speech.message.tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-stone-200 bg-stone-50 text-stone-600")}>
              {speech.message.text}
            </p>
          ) : null}
          {recorder.error ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{recorder.error}</p> : null}
          {saveMessage ? <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{saveMessage}</p> : null}
          {saveError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{saveError}</p> : null}
        </aside>
      </div>
    </section>
  );
}
