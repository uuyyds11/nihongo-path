"use client";

import { Play, Square, Volume2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  getPronunciationMoraAudioPath,
  type PronunciationMora,
  type PronunciationPracticeGroup,
} from "@/lib/curriculum/pronunciation-coach";
import { cn } from "@/lib/utils";

type PlaybackPlan = {
  indexes: number[];
  gapMs: number;
  completionLabel: string;
};

export function MoraCoach({
  morae,
  practiceGroups,
}: {
  morae: PronunciationMora[];
  practiceGroups: PronunciationPracticeGroup[];
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<number[]>([]);
  const gapRef = useRef(0);
  const completionLabelRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fallbackMora, setFallbackMora] = useState<PronunciationMora | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      queueRef.current = [];
      if (audioRef.current && !audioRef.current.paused) audioRef.current.pause();
    },
    [],
  );

  function clearTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopPlayback(updateStatus = false) {
    clearTimer();
    queueRef.current = [];
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setActiveIndex(null);
    setIsPlaying(false);
    if (updateStatus) setStatus("已停止教读。");
  }

  async function playNext() {
    const nextIndex = queueRef.current.shift();
    if (nextIndex === undefined) {
      setActiveIndex(null);
      setIsPlaying(false);
      setStatus(completionLabelRef.current);
      return;
    }

    const audio = audioRef.current;
    const currentMora = morae[nextIndex];
    if (!audio || !currentMora) {
      setError("当前单音暂时无法播放，你仍可看读音手动跟读。");
      stopPlayback();
      return;
    }

    setActiveIndex(nextIndex);
    setStatus(`正在读：${currentMora.kana}（${currentMora.romaji}）`);
    audio.src = getPronunciationMoraAudioPath(currentMora.audioKey);
    audio.currentTime = 0;

    try {
      const result = audio.play();
      if (result) await result;
    } catch {
      setFallbackMora(currentMora);
      setError("当前浏览器阻止了自动播放，请使用下方控件播放这个单音。");
      stopPlayback();
    }
  }

  function startPlayback(plan: PlaybackPlan) {
    stopPlayback();
    setError(null);
    setFallbackMora(null);
    queueRef.current = [...plan.indexes];
    gapRef.current = plan.gapMs;
    completionLabelRef.current = plan.completionLabel;
    setIsPlaying(true);
    void playNext();
  }

  function handleEnded() {
    clearTimer();
    timerRef.current = setTimeout(() => {
      void playNext();
    }, gapRef.current);
  }

  return (
    <section className="mt-5 border-t border-stone-200 pt-5" aria-labelledby="mora-coach-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-red-800">一个音一个音教</p>
          <h4
            id="mora-coach-title"
            className="mt-1 text-balance text-lg font-semibold text-stone-950"
          >
            先听单音，再把音拍慢慢接起来。
          </h4>
          <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
            每个假名是一拍。红框亮到哪个音，就跟着读哪个音。
          </p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          onClick={() =>
            isPlaying
              ? stopPlayback(true)
              : startPlayback({
                  indexes: morae.map((_, index) => index),
                  gapMs: 360,
                  completionLabel: "逐音教读完成，现在试着听整段示范。",
                })
          }
        >
          {isPlaying ? (
            <Square aria-hidden="true" className="size-4" strokeWidth={1.8} />
          ) : (
            <Play aria-hidden="true" className="size-4" strokeWidth={1.8} />
          )}
          {isPlaying ? "停止教读" : "开始逐音教读"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="单音练习">
        {morae.map((item, index) => (
          <button
            key={`${item.kana}-${item.romaji}-${index}`}
            type="button"
            aria-current={activeIndex === index ? "true" : undefined}
            aria-label={`播放单音 ${item.kana} ${item.romaji}`}
            className={cn(
              "grid size-16 shrink-0 place-items-center content-center rounded-lg border bg-white text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
              activeIndex === index
                ? "border-red-700 bg-red-50 text-red-900"
                : "border-stone-300 text-stone-800 hover:border-red-600",
            )}
            onClick={() =>
              startPlayback({
                indexes: [index],
                gapMs: 0,
                completionLabel: "单音完成，可以自己再读一次。",
              })
            }
          >
            <span className="text-xl font-semibold leading-none">{item.kana}</span>
            <span className="text-xs leading-none text-stone-500">{item.romaji}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold text-stone-800">小段合读</p>
        <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
          单音读稳后，用更短的间隔把两三个音接起来。
        </p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="小段合读练习">
          {practiceGroups.map((practiceGroup) => (
            <button
              key={practiceGroup.label}
              type="button"
              aria-label={`播放小段 ${practiceGroup.label}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() =>
                startPlayback({
                  indexes: practiceGroup.moraIndexes,
                  gapMs: 120,
                  completionLabel: `“${practiceGroup.label}”合读完成，再跟读一次。`,
                })
              }
            >
              <Volume2 aria-hidden="true" className="size-4 text-red-700" strokeWidth={1.8} />
              {practiceGroup.label}
            </button>
          ))}
        </div>
      </div>

      {status ? (
        <p className="mt-4 text-pretty text-sm font-medium text-stone-700" role="status">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-pretty text-sm font-medium text-red-800">{error}</p>
      ) : null}
      {fallbackMora ? (
        <audio
          aria-label={`手动播放 ${fallbackMora.kana}`}
          className="mt-3 h-10 w-full max-w-72"
          controls
          controlsList="nodownload noplaybackrate"
          preload="metadata"
          src={getPronunciationMoraAudioPath(fallbackMora.audioKey)}
        >
          当前浏览器无法播放音频。
        </audio>
      ) : null}
      <audio
        ref={audioRef}
        aria-label="逐音教读音频"
        className="sr-only"
        preload="auto"
        onEnded={handleEnded}
      />
    </section>
  );
}
