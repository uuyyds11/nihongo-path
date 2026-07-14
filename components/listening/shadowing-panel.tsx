"use client";

import { Check, Mic, RotateCcw, Square, Volume2 } from "lucide-react";
import React, { useRef, useState } from "react";
import { usePronunciationRecorder } from "@/components/kana/use-pronunciation-recorder";
import type {
  ListeningProgressRecord,
  ShadowingStatus,
} from "@/lib/listening/types";

export function ShadowingPanel({
  knowledgeItemId,
  audioPath,
  onProgress,
  onCompleted,
}: {
  knowledgeItemId: string;
  audioPath: string;
  onProgress(progress: ListeningProgressRecord): void;
  onCompleted?(): void;
}) {
  const recorder = usePronunciationRecorder({ maxRecordingMs: 30_000 });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const startedAt = useRef(Date.now());

  async function submit(status: Exclude<ShadowingStatus, "unseen">) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/listening/${knowledgeItemId}/shadowing`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            status,
            responseTimeMs: Math.min(
              Date.now() - startedAt.current,
              3_600_000,
            ),
          }),
        },
      );
      const payload = (await response.json()) as {
        progress?: ListeningProgressRecord;
        error?: string;
      };
      if (!response.ok || !payload.progress) {
        throw new Error(payload.error ?? "无法提交跟读自评。");
      }
      onProgress(payload.progress);
      onCompleted?.();
      setMessage(
        status === "steady"
          ? "已记录为读稳了，之后会按记忆计划复习。"
          : "已记录为还需练习，这段材料会更早回到复习。",
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法提交跟读自评。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-800">
            <Volume2 aria-hidden="true" className="size-4 text-red-700" />
            标准音频
          </span>
          <audio
            className="h-11 w-full"
            controls
            controlsList="nodownload"
            preload="metadata"
            src={audioPath}
          >
            当前浏览器无法播放音频。
          </audio>
        </div>
        <div className="grid content-start gap-3 border-t border-stone-200 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <span className="text-sm font-semibold text-stone-800">我的录音</span>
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
              {recorder.isRecording ? (
                <Square aria-hidden="true" className="size-4" />
              ) : (
                <Mic aria-hidden="true" className="size-4" />
              )}
              {recorder.isRecording ? "停止录音" : "开始录音"}
            </button>
            {recorder.audioUrl ? (
              <button
                type="button"
                onClick={recorder.clearRecording}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                重新录制
              </button>
            ) : null}
          </div>
          {recorder.audioUrl ? (
            <audio className="h-11 w-full" controls src={recorder.audioUrl}>
              当前浏览器无法回放录音。
            </audio>
          ) : (
            <p className="text-pretty text-sm leading-6 text-stone-600">
              麦克风不可用时，也可以手动跟读并完成自评。
            </p>
          )}
          {recorder.error ? (
            <p className="text-pretty text-sm font-medium text-red-800" role="alert">
              {recorder.error}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-stone-800">
          对照标准音和自己的录音后，自评这一次
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit("steady")}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            <Check aria-hidden="true" className="size-4" />
            这次读稳了
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit("needs_practice")}
            className="min-h-11 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200 disabled:opacity-50"
          >
            还需要练习
          </button>
        </div>
      </div>
      {message ? (
        <p className="text-pretty text-sm font-medium text-stone-700">{message}</p>
      ) : null}
      {error ? (
        <p className="text-pretty text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
