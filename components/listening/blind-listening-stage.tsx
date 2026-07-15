"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";

export function BlindListeningStage({
  coach,
  completed,
  busy,
  onAudioCompleted,
  onAudioError,
  onBypass,
}: {
  coach: PronunciationCoachDefinition;
  completed: boolean;
  busy: boolean;
  onAudioCompleted: () => void;
  onAudioError: () => void;
  onBypass?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <section aria-labelledby="blind-listening-title" className="grid gap-6">
      <div>
        <p className="text-sm font-semibold text-red-800">阶段 1 · 盲听</p>
        <h2 id="blind-listening-title" className="mt-2 text-balance text-2xl font-semibold text-stone-950">
          先只听声音
        </h2>
        <p className="mt-2 max-w-[60ch] text-pretty leading-7 text-stone-600">
          不看原文，先听出场景、停顿和你已经认识的词。
        </p>
      </div>

      <div className="border-y border-stone-200 py-6">
        <N5AudioPlayer
          level="n5"
          audioKey={coach.normalAudioKey}
          label="正常速度"
          speed="normal"
          onEnded={onAudioCompleted}
          onError={() => {
            setFailed(true);
            onAudioError();
          }}
        />
        {completed ? <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">已完整听完</p> : null}
        {failed ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-red-800">
            <AlertCircle aria-hidden="true" className="size-4" />
            <span>音频播放失败，请先重试播放器。</span>
            {onBypass ? <button type="button" disabled={busy} className="min-h-11 font-semibold underline underline-offset-4" onClick={onBypass}>仍无法播放，跳过音频</button> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
