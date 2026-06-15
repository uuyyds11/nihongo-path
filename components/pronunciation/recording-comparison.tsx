"use client";

import React from "react";
import { Mic, RotateCcw, Square } from "lucide-react";
import { N5AudioPlayer } from "@/components/pronunciation/n5-audio-player";
import { usePronunciationRecorder } from "@/components/kana/use-pronunciation-recorder";

export function RecordingComparison({
  level,
  normalAudioKey,
}: {
  level: "n5" | "n4";
  normalAudioKey: string;
}) {
  const recorder = usePronunciationRecorder();

  return (
    <section className="grid gap-4" aria-labelledby="recording-comparison-title">
      <div>
        <p className="text-sm font-semibold text-red-800">录音对照</p>
        <h3
          id="recording-comparison-title"
          className="mt-1 text-balance text-xl font-semibold text-stone-950"
        >
          听一次标准音，再听自己的读音。
        </h3>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-stone-200 bg-white p-4">
          <N5AudioPlayer
            level={level}
            audioKey={normalAudioKey}
            label="标准完整句"
            speed="normal"
            compact
          />
        </div>
        <div className="grid content-start gap-3 border border-stone-200 bg-white p-4">
          <span className="text-sm font-semibold text-stone-700">我的录音</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() =>
                recorder.isRecording
                  ? recorder.stopRecording()
                  : void recorder.startRecording()
              }
            >
              {recorder.isRecording ? (
                <Square aria-hidden="true" className="size-4" strokeWidth={1.8} />
              ) : (
                <Mic aria-hidden="true" className="size-4" strokeWidth={1.8} />
              )}
              {recorder.isRecording ? "停止录音" : "开始录音"}
            </button>
            {recorder.audioUrl ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                onClick={recorder.clearRecording}
              >
                <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
                重新录制
              </button>
            ) : null}
          </div>
          {recorder.audioUrl ? (
            <audio className="h-11 w-full max-w-80" controls src={recorder.audioUrl}>
              当前浏览器无法回放录音。
            </audio>
          ) : (
            <p className="text-pretty text-sm leading-6 text-stone-500">
              录音是可选的。无法使用麦克风时，仍可完成听音、拆读和自评。
            </p>
          )}
          {recorder.error ? (
            <p className="text-pretty text-sm font-medium text-red-800">{recorder.error}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
