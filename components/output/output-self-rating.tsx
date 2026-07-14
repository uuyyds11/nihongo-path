"use client";

import { Check, Mic, RotateCcw } from "lucide-react";
import React, { useRef, useState } from "react";
import { usePronunciationRecorder } from "@/components/kana/use-pronunciation-recorder";
import type {
  OutputProgressRecord,
  OutputSelfRating as OutputSelfRatingValue,
  OutputWorkspaceData,
} from "@/lib/output/types";
import { PremiumSurface } from "@/components/ui/premium-page";

export function OutputSelfRating({
  task,
  onProgress,
  onCompleted,
}: {
  task: OutputWorkspaceData;
  onProgress(progress: OutputProgressRecord): void;
  onCompleted?(): void;
}) {
  const recorder = usePronunciationRecorder({ maxRecordingMs: 30_000 });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const startedAt = useRef(Date.now());

  async function submit(rating: OutputSelfRatingValue) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/output/${task.id}/self-rating`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          rating,
          responseTimeMs: Math.min(Date.now() - startedAt.current, 3_600_000),
        }),
      });
      const payload = (await response.json()) as {
        progress?: OutputProgressRecord;
        error?: string;
      };
      if (!response.ok || !payload.progress) {
        throw new Error(payload.error ?? "无法提交输出自评。");
      }
      onProgress(payload.progress);
      onCompleted?.();
      setMessage(
        rating === "steady"
          ? "这次输出已经记为稳了，后面会自然进入复习。"
          : rating === "almost"
            ? "这次已经接近成形，下次继续把表达补完整。"
            : "这次已记为还不稳，系统会更早提醒你回来练。",
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法提交输出自评。");
    } finally {
      setPending(false);
    }
  }

  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <h2 className="text-balance text-xl font-semibold text-stone-950">对照修正</h2>
        <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
          你可以先口头再读一次，也可以录下来回放，最后给自己一个诚实的判断。
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid gap-3 rounded-[22px] bg-stone-100 p-4">
          <p className="text-sm font-semibold text-stone-900">教读提醒</p>
          <ul className="grid gap-2 text-sm leading-6 text-stone-700">
            {task.coachingNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
        <div className="grid gap-3 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5">
          <p className="text-sm font-semibold text-stone-900">我的跟读 / 复述录音</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                recorder.isRecording
                  ? recorder.stopRecording()
                  : void recorder.startRecording()
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500"
            >
              <Mic aria-hidden="true" className="size-4" />
              {recorder.isRecording ? "停止录音" : "开始录音"}
            </button>
            {recorder.audioUrl ? (
              <button
                type="button"
                onClick={recorder.clearRecording}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-100"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                重新录制
              </button>
            ) : null}
          </div>
          {recorder.audioUrl ? (
            <audio className="h-11 w-full" controls src={recorder.audioUrl}>
              当前浏览器无法播放录音。
            </audio>
          ) : (
            <p className="text-pretty text-sm leading-6 text-stone-600">
              没有麦克风也没关系，你可以先口头练完再手动自评。
            </p>
          )}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-stone-800">这一轮你觉得自己做到哪一步了？</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit("steady")}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            <Check aria-hidden="true" className="size-4" />
            这次稳了
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit("almost")}
            className="min-h-11 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200 disabled:opacity-50"
          >
            基本可以
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit("needs_practice")}
            className="min-h-11 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200 disabled:opacity-50"
          >
            还不稳
          </button>
        </div>
      </div>

      {message ? <p className="text-pretty text-sm font-medium text-stone-700">{message}</p> : null}
      {error ? (
        <p className="text-pretty text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      </div>
    </PremiumSurface>
  );
}
