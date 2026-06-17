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
  const recommended =
    tracks.find((track) => track.progress.lastPracticedAt && track.progress.shadowingStatus !== "steady") ??
    tracks.find((track) => track.progress.lastPracticedAt) ??
    tracks[0];

  return (
    <main className="grid max-w-6xl gap-6">
      <header className="grid gap-5 border-b border-stone-300 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.35fr)] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-red-800">听力实验室</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
            每次只练一段，先听懂，再跟读。
          </h1>
          <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
            材料覆盖 N5 到 N1。听写和跟读结果会沉淀到复习与成长复盘里。
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-stone-300 bg-stone-50 p-3">
          <Metric label="课程音频" value={tracks.length} />
          <Metric label="已开始" value={practicedCount} />
        </div>
      </header>

      {recommended ? (
        <section className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-red-800">推荐继续练</p>
              <h2 className="mt-1 text-xl font-semibold text-stone-950">
                {recommended.title}
              </h2>
              <p className="mt-1 text-sm leading-6 text-stone-700">
                {recommended.topicTitle}，{recommended.focus}
              </p>
            </div>
            <Link
              href={`/listening/${recommended.knowledgeItemId}`}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800"
            >
              去听写跟读
              <Play aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </Link>
          </div>
        </section>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-stone-300 bg-stone-50 p-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="px-1 text-sm font-semibold text-stone-700">按等级筛选</span>
        <div className="flex gap-1 overflow-x-auto" aria-label="按等级筛选">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={level === filter.value}
              onClick={() => setLevel(filter.value)}
              className={cn(
                "min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
                level === filter.value
                  ? "bg-red-700 text-white"
                  : "text-stone-600 hover:bg-white hover:text-stone-950",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {visibleTracks.length > 0 ? (
        <section className="grid gap-2" aria-label="听力材料">
          {visibleTracks.map((track) => {
            const score = Math.round(track.progress.dictationBestScore * 100);
            const practiced = track.progress.lastPracticedAt !== null;
            return (
              <Link
                key={track.knowledgeItemId}
                href={`/listening/${track.knowledgeItemId}`}
                className="group grid gap-3 rounded-lg border border-stone-300 bg-white p-4 transition-colors hover:border-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 md:grid-cols-[1fr_auto] md:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">
                      {track.level.toUpperCase()}
                    </span>
                    <span className="text-sm text-stone-500">{track.topicTitle}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-stone-950">{track.title}</h2>
                  <p className="mt-1 line-clamp-1 text-sm leading-6 text-stone-600">
                    {track.focus}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-stone-600 md:justify-end">
                  <span className="inline-flex items-center gap-1.5">
                    <AudioLines aria-hidden="true" className="size-4" />
                    {track.progress.playCount + track.progress.slowPlayCount} 次播放
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    {practiced ? `最佳听写 ${score}%` : "尚未练习"}
                  </span>
                  <span className="rounded-lg bg-stone-100 px-3 py-2 font-semibold text-stone-800 group-hover:bg-red-700 group-hover:text-white">
                    {practiced ? "继续练" : "开始练习"}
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

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-2xl font-semibold tabular-nums text-stone-950">{value}</p>
      <p className="text-sm text-stone-600">{label}</p>
    </div>
  );
}
