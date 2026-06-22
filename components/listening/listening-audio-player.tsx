"use client";

import { Gauge, Play, RotateCcw } from "lucide-react";
import React, { useRef, useState } from "react";
import type {
  ListeningEventType,
  ListeningProgressRecord,
} from "@/lib/listening/types";

export function ListeningAudioPlayer({
  knowledgeItemId,
  audioPath,
  onProgress,
}: {
  knowledgeItemId: string;
  audioPath: string;
  onProgress(progress: ListeningProgressRecord): void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");

  async function play(speed: 1 | 0.75, restart: boolean) {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    audio.playbackRate = speed;
    if (restart) audio.currentTime = 0;

    try {
      await audio.play();
      await record(speed === 0.75 ? "slow_play" : "play");
    } catch {
      setError(
        audio.error
          ? "音频资源暂不可用，请刷新后重试。"
          : "浏览器阻止了自动播放，请使用下方播放器的播放键。",
      );
    }
  }

  async function record(eventType: ListeningEventType) {
    try {
      const response = await fetch(
        `/api/listening/${knowledgeItemId}/event`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({ eventType }),
        },
      );
      const result = (await response.json()) as {
        progress?: ListeningProgressRecord;
      };
      if (response.ok && result.progress) onProgress(result.progress);
    } catch {
      // Playback remains useful when the optional counter cannot be saved.
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void play(1, false)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <Play aria-hidden="true" className="size-4" />
          标准播放
        </button>
        <button
          type="button"
          onClick={() => void play(0.75, true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <Gauge aria-hidden="true" className="size-4" />
          0.75 倍慢速
        </button>
        <button
          type="button"
          onClick={() => void play(1, true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          从头重听
        </button>
      </div>
      <audio
        ref={audioRef}
        className="h-11 w-full max-w-xl"
        controls
        controlsList="nodownload"
        preload="metadata"
        src={audioPath}
        onError={() => setError("音频资源暂不可用，请刷新后重试。")}
      >
        当前浏览器无法播放音频。
      </audio>
      {error ? (
        <p className="text-pretty text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
