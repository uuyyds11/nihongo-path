"use client";

import { AudioLines, CheckCircle2, Play } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import type {
  ListeningLevel,
  ListeningTrackSummary,
} from "@/lib/listening/types";
import { cn } from "@/lib/utils";

const filters: Array<{ value: "all" | ListeningLevel; label: string }> = [
  { value: "all", label: "全部" },
  { value: "n5", label: "N5" },
  { value: "n4", label: "N4" },
  { value: "n3", label: "N3" },
  { value: "n2", label: "N2" },
  { value: "n1", label: "N1" },
];

export function ListeningLibrary({
  tracks,
}: {
  tracks: ListeningTrackSummary[];
}) {
  const [level, setLevel] = useState<"all" | ListeningLevel>("all");
  const visibleTracks = useMemo(
    () =>
      level === "all"
        ? tracks
        : tracks.filter((track) => track.level === level),
    [level, tracks],
  );
  const practicedCount = tracks.filter(
    (track) => track.progress.lastPracticedAt,
  ).length;

  return (
    <main className="grid max-w-6xl gap-7">
      <header className="border-b border-stone-300 pb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-red-800">听力实验室</p>
            <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
              从盲听到跟读，完整练完一段日语。
            </h1>
            <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
              课程材料覆盖 N5 到 N1。每次只处理一段音频，听写和跟读结果会进入复习计划。
            </p>
          </div>
          <div className="flex gap-6 border-t border-stone-200 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-950">
                {tracks.length}
              </p>
              <p className="text-sm text-stone-600">课程音频</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-950">
                {practicedCount}
              </p>
              <p className="text-sm text-stone-600">已开始</p>
            </div>
          </div>
        </div>
      </header>

      <div
        className="flex gap-1 overflow-x-auto border-b border-stone-300 pb-3"
        aria-label="按等级筛选"
      >
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={level === filter.value}
            onClick={() => setLevel(filter.value)}
            className={cn(
              "min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
              level === filter.value
                ? "bg-red-700 text-white"
                : "text-stone-600 hover:bg-white hover:text-stone-950",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {visibleTracks.length > 0 ? (
        <section className="grid gap-3 md:grid-cols-2" aria-label="听力材料">
          {visibleTracks.map((track) => {
            const score = Math.round(track.progress.dictationBestScore * 100);
            const practiced = track.progress.lastPracticedAt !== null;
            return (
              <Link
                key={track.knowledgeItemId}
                href={`/listening/${track.knowledgeItemId}`}
                className="group grid gap-4 rounded-lg border border-stone-300 bg-white p-5 hover:border-red-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">
                        {track.level.toUpperCase()}
                      </span>
                      <span className="text-sm text-stone-500">
                        {track.topicTitle}
                      </span>
                    </div>
                    <h2 className="mt-3 text-balance text-xl font-semibold text-stone-950">
                      {track.title}
                    </h2>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-stone-100 text-stone-700 group-hover:bg-red-700 group-hover:text-white">
                    <Play aria-hidden="true" className="size-4" />
                  </span>
                </div>
                <p className="line-clamp-2 text-pretty text-sm leading-6 text-stone-600">
                  {track.focus}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200 pt-3 text-sm text-stone-600">
                  <span className="inline-flex items-center gap-1.5">
                    <AudioLines aria-hidden="true" className="size-4" />
                    播放 {track.progress.playCount + track.progress.slowPlayCount} 次
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    {practiced ? `最佳听写 ${score}%` : "尚未练习"}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      ) : (
        <section className="rounded-lg border border-stone-300 bg-white p-6">
          <h2 className="text-balance text-xl font-semibold text-stone-950">
            这个等级暂无听力材料
          </h2>
          <button
            type="button"
            onClick={() => setLevel("all")}
            className="mt-4 min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
          >
            查看全部材料
          </button>
        </section>
      )}
    </main>
  );
}
