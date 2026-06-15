"use client";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Headphones,
  ListMusic,
  PenLine,
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { DictationPanel } from "@/components/listening/dictation-panel";
import { ListeningAudioPlayer } from "@/components/listening/listening-audio-player";
import { ShadowingPanel } from "@/components/listening/shadowing-panel";
import type {
  ListeningProgressRecord,
  ListeningWorkspaceData,
} from "@/lib/listening/types";

export function ListeningWorkspace({
  initialData,
}: {
  initialData: ListeningWorkspaceData;
}) {
  const [progress, setProgress] = useState(initialData.progress);
  const [transcriptVisible, setTranscriptVisible] = useState(false);
  const [selectedSentence, setSelectedSentence] = useState(0);

  async function revealTranscript() {
    setTranscriptVisible(true);
    try {
      const response = await fetch(
        `/api/listening/${initialData.knowledgeItemId}/event`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({ eventType: "reveal_transcript" }),
        },
      );
      const payload = (await response.json()) as {
        progress?: ListeningProgressRecord;
      };
      if (response.ok && payload.progress) setProgress(payload.progress);
    } catch {
      // Revealing the transcript remains useful when the counter cannot be saved.
    }
  }

  async function completeSession(nextProgress: ListeningProgressRecord) {
    setProgress(nextProgress);
    try {
      const response = await fetch(
        `/api/listening/${initialData.knowledgeItemId}/event`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({ eventType: "complete_session" }),
        },
      );
      const payload = (await response.json()) as {
        progress?: ListeningProgressRecord;
      };
      if (response.ok && payload.progress) setProgress(payload.progress);
    } catch {
      // The shadowing evidence has already been saved by its own request.
    }
  }

  return (
    <main className="grid max-w-5xl gap-7">
      <header className="border-b border-stone-300 pb-6">
        <Link
          href="/listening"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700 hover:text-red-800"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          返回听力材料
        </Link>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-red-800">
              {initialData.level.toUpperCase()} · {initialData.topicTitle}
            </p>
            <h1 className="mt-2 text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
              {initialData.title}
            </h1>
            <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
              {initialData.focus}
            </p>
          </div>
          <div className="flex gap-5 text-sm text-stone-600">
            <span>
              播放{" "}
              <strong className="tabular-nums text-stone-950">
                {progress.playCount + progress.slowPlayCount}
              </strong>
            </span>
            <span>
              最佳听写{" "}
              <strong className="tabular-nums text-stone-950">
                {Math.round(progress.dictationBestScore * 100)}%
              </strong>
            </span>
          </div>
        </div>
      </header>

      <ol className="grid gap-6">
        <li className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 sm:p-6">
          <StepHeading
            number="1"
            icon={Headphones}
            title="先盲听，抓住主要信息"
            description="先不看原文，听出人物、时间、地点和主要动作。"
          />
          <ListeningAudioPlayer
            knowledgeItemId={initialData.knowledgeItemId}
            audioPath={initialData.audioPath}
            onProgress={setProgress}
          />
        </li>

        <li className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 sm:p-6">
          <StepHeading
            number="2"
            icon={ListMusic}
            title="慢速重听，逐句核对"
            description="切换当前关注句，再用上方的慢速和重听控制反复确认。"
          />
          {!transcriptVisible ? (
            <button
              type="button"
              onClick={() => void revealTranscript()}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-red-400"
            >
              <Eye aria-hidden="true" className="size-4" />
              显示原文
            </button>
          ) : (
            <div className="grid gap-3">
              <div className="flex gap-2 overflow-x-auto pb-1" aria-label="原文句子">
                {initialData.sentences.map((sentence, index) => (
                  <button
                    key={`${index}-${sentence}`}
                    type="button"
                    aria-pressed={selectedSentence === index}
                    onClick={() => setSelectedSentence(index)}
                    className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold ${
                      selectedSentence === index
                        ? "bg-red-700 text-white"
                        : "border border-stone-300 bg-white text-stone-700"
                    }`}
                  >
                    第 {index + 1} 句
                  </button>
                ))}
              </div>
              <p
                lang="ja"
                className="rounded-lg bg-stone-100 p-4 text-pretty text-xl leading-9 text-stone-950"
              >
                {initialData.sentences[selectedSentence]}
              </p>
              <p className="text-pretty text-sm leading-6 text-stone-600">
                {initialData.summary}
              </p>
            </div>
          )}
        </li>

        <li className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 sm:p-6">
          <StepHeading
            number="3"
            icon={PenLine}
            title="完成听写，找出漏听位置"
            description="汉字和假名都可以，系统会忽略空格和常见标点后计算相似度。"
          />
          <DictationPanel
            knowledgeItemId={initialData.knowledgeItemId}
            onProgress={setProgress}
          />
        </li>

        <li className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 sm:p-6">
          <StepHeading
            number="4"
            icon={Headphones}
            title="跟读并回听自己的声音"
            description="先模仿节奏和停顿，再比较标准音与录音，最后完成自评。"
          />
          <ShadowingPanel
            knowledgeItemId={initialData.knowledgeItemId}
            audioPath={initialData.audioPath}
            onProgress={(nextProgress) => void completeSession(nextProgress)}
          />
        </li>
      </ol>

      <footer className="flex flex-col gap-3 border-t border-stone-300 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-pretty text-sm leading-6 text-stone-600">
          已完成 {progress.completedSessionCount} 次完整训练，跟读状态：
          {progress.shadowingStatus === "steady"
            ? "读稳了"
            : progress.shadowingStatus === "needs_practice"
              ? "还需练习"
              : "尚未自评"}
        </p>
        {initialData.nextTrackId ? (
          <Link
            href={`/listening/${initialData.nextTrackId}`}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
          >
            下一段听力
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <Link
            href="/listening"
            className="inline-flex min-h-11 w-fit items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800"
          >
            返回材料列表
          </Link>
        )}
      </footer>
    </main>
  );
}

function StepHeading({
  number,
  icon: Icon,
  title,
  description,
}: {
  number: string;
  icon: typeof Headphones;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-red-50 font-semibold tabular-nums text-red-800">
        {number}
      </span>
      <div>
        <h2 className="inline-flex items-center gap-2 text-balance text-xl font-semibold text-stone-950">
          <Icon aria-hidden="true" className="size-5 text-red-700" />
          {title}
        </h2>
        <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
          {description}
        </p>
      </div>
    </div>
  );
}
