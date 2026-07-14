"use client";

import { ArrowRight, ListMusic } from "lucide-react";
import React from "react";
import { DictationPanel } from "@/components/listening/dictation-panel";
import { ListeningAudioPlayer } from "@/components/listening/listening-audio-player";
import { PremiumSurface } from "@/components/ui/premium-page";
import type {
  ListeningProgressRecord,
  ListeningWorkspaceData,
} from "@/lib/listening/types";
import { cn } from "@/lib/utils";

export function IntensiveListeningStep({
  data,
  pending,
  onSentence,
  onAdvance,
  onProgress,
}: {
  data: ListeningWorkspaceData;
  pending: boolean;
  onSentence(index: number): Promise<void>;
  onAdvance(): Promise<void>;
  onProgress(progress: ListeningProgressRecord): void;
}) {
  const selectedIndex = Math.min(
    Math.max(data.progress.currentSentenceIndex, 0),
    Math.max(data.sentences.length - 1, 0),
  );

  return (
    <PremiumSurface>
      <div className="grid gap-6">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
            <ListMusic aria-hidden="true" className="size-4" />
            初学专属步骤
          </p>
          <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
            逐句精听
          </h2>
          <p className="mt-2 max-w-[66ch] text-pretty leading-7 text-stone-600">
            切换当前关注句，配合慢速播放和听写找出漏听位置。句子断点会立即保存。
          </p>
        </div>

        <ListeningAudioPlayer
          knowledgeItemId={data.knowledgeItemId}
          audioPath={data.audioPath}
          onProgress={onProgress}
        />

        <section className="grid gap-3 rounded-[22px] bg-stone-100 p-4">
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="原文句子">
            {data.sentences.map((sentence, index) => (
              <button
                key={`${index}-${sentence}`}
                type="button"
                aria-pressed={selectedIndex === index}
                disabled={pending}
                onClick={() => void onSentence(index)}
                className={cn(
                  "min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold disabled:opacity-50",
                  selectedIndex === index
                    ? "bg-red-600 text-white"
                    : "bg-white text-stone-700 ring-1 ring-black/5",
                )}
              >
                第 {index + 1} 句
              </button>
            ))}
          </div>
          <p lang="ja" className="text-pretty text-xl leading-9 text-stone-950">
            {data.sentences[selectedIndex]}
          </p>
          <p className="text-pretty text-sm leading-6 text-stone-600">
            {data.summary}
          </p>
        </section>

        <DictationPanel
          knowledgeItemId={data.knowledgeItemId}
          onProgress={onProgress}
        />

        <button
          type="button"
          disabled={pending}
          onClick={() => void onAdvance()}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          进入跟读
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </PremiumSurface>
  );
}
