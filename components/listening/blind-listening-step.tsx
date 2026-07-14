"use client";

import { ArrowRight, Headphones } from "lucide-react";
import React from "react";
import { ListeningAudioPlayer } from "@/components/listening/listening-audio-player";
import { PremiumSurface } from "@/components/ui/premium-page";
import type {
  ListeningDifficultyRating,
  ListeningProgressRecord,
  ListeningWorkspaceData,
} from "@/lib/listening/types";
import { cn } from "@/lib/utils";

const ratingOptions: Array<{
  value: ListeningDifficultyRating;
  label: string;
  description: string;
}> = [
  { value: "easy", label: "容易", description: "大意和细节都比较清楚" },
  { value: "suitable", label: "合适", description: "能抓住大意，还有漏听" },
  { value: "hard", label: "困难", description: "只能听出少量关键词" },
];

export function BlindListeningStep({
  data,
  pending,
  onStart,
  onDifficulty,
  onAdvance,
  onProgress,
}: {
  data: ListeningWorkspaceData;
  pending: boolean;
  onStart(): Promise<void>;
  onDifficulty(value: ListeningDifficultyRating): Promise<void>;
  onAdvance(): Promise<void>;
  onProgress(progress: ListeningProgressRecord): void;
}) {
  const started = data.loop.status === "in_progress";
  const needsDifficulty = data.loop.stage === "initial";

  return (
    <PremiumSurface>
      <div className="grid gap-5">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
            <Headphones aria-hidden="true" className="size-4" />
            {needsDifficulty ? "初次建立整体印象" : "复习阶段先检查整体理解"}
          </p>
          <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
            先完整听一遍
          </h2>
          <p className="mt-2 max-w-[66ch] text-pretty leading-7 text-stone-600">
            暂时不看原文，先听人物、时间、地点和主要动作。系统会在后续步骤逐渐减少提示。
          </p>
        </div>

        {!started ? (
          <button
            type="button"
            disabled={pending || (data.loop.status === "scheduled" && !data.loop.isDue)}
            onClick={() => void onStart()}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowRight aria-hidden="true" className="size-4" />
            {data.loop.status === "scheduled" ? "开始本阶复习" : "开始八阶训练"}
          </button>
        ) : (
          <>
            <ListeningAudioPlayer
              knowledgeItemId={data.knowledgeItemId}
              audioPath={data.audioPath}
              onProgress={onProgress}
            />

            {needsDifficulty ? (
              <fieldset className="grid gap-3">
                <legend className="text-sm font-semibold text-stone-900">
                  这次盲听的体感难度
                </legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {ratingOptions.map((option) => {
                    const selected = data.progress.difficultyRating === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={selected}
                        disabled={pending}
                        onClick={() => void onDifficulty(option.value)}
                        className={cn(
                          "min-h-20 rounded-2xl px-4 py-3 text-left ring-1 ring-black/5 disabled:opacity-50",
                          selected
                            ? "bg-red-600 text-white ring-red-600"
                            : "bg-stone-100 text-stone-800 hover:bg-stone-200",
                        )}
                      >
                        <strong className="block text-sm">{option.label}</strong>
                        <span className={cn("mt-1 block text-xs leading-5", selected ? "text-red-50" : "text-stone-500")}>
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            <button
              type="button"
              disabled={pending || (needsDifficulty && !data.progress.difficultyRating)}
              onClick={() => void onAdvance()}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {needsDifficulty ? "进入逐句精听" : "进入跟读"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </>
        )}
      </div>
    </PremiumSurface>
  );
}
