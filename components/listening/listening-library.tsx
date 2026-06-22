"use client";

import { AudioLines, CheckCircle2, Play } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import type {
  ListeningLevel,
  ListeningTrackSummary,
} from "@/lib/listening/types";
import { cn } from "@/lib/utils";
import { PremiumMetric, PremiumPageHero, PremiumSurface } from "@/components/ui/premium-page";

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
    <main className="grid max-w-6xl gap-6 overflow-x-hidden">
      <PremiumPageHero
        eyebrow="听力实验室"
        title="每次只练一段，先听懂，再跟读。"
        description="材料覆盖 N5 到 N1。听写和跟读结果会沉淀到复习与成长复盘里。"
        icon={AudioLines}
        aside={<div className="grid grid-cols-2 gap-2"><PremiumMetric label="课程音频" value={tracks.length} /><PremiumMetric label="已开始" value={practicedCount} /></div>}
      />

      {recommended ? (
        <section className="rounded-[28px] bg-red-50/80 p-5 ring-1 ring-red-900/10">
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
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98]"
            >
              去听写跟读
              <Play aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </Link>
          </div>
        </section>
      ) : null}

      <div className="flex flex-col gap-3 rounded-[26px] bg-white p-4 shadow-[0_16px_45px_rgba(15,23,42,0.055)] ring-1 ring-black/5 sm:flex-row sm:items-center sm:justify-between">
        <span className="px-1 text-sm font-semibold text-stone-700">按等级筛选</span>
        <div className="flex gap-1 overflow-x-auto rounded-full bg-stone-100 p-1.5" aria-label="按等级筛选">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={level === filter.value}
              onClick={() => setLevel(filter.value)}
              className={cn(
                "min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600",
                level === filter.value
                  ? "bg-stone-950 text-white"
                  : "text-stone-600 hover:bg-white hover:text-stone-950",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {visibleTracks.length > 0 ? (
        <PremiumSurface aria-label="听力材料">
          <div className="grid gap-2">
          {visibleTracks.map((track) => {
            const score = Math.round(track.progress.dictationBestScore * 100);
            const practiced = track.progress.lastPracticedAt !== null;
            return (
              <Link
                key={track.knowledgeItemId}
                href={`/listening/${track.knowledgeItemId}`}
                className="group grid gap-3 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 md:grid-cols-[1fr_auto] md:items-center"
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
                  <span className="rounded-full bg-white px-3 py-2 font-semibold text-stone-800 ring-1 ring-black/5 group-hover:bg-stone-950 group-hover:text-white">
                    {practiced ? "继续练" : "开始练习"}
                  </span>
                </div>
              </Link>
            );
          })}
          </div>
        </PremiumSurface>
      ) : (
        <PremiumSurface>
          <h2 className="text-balance text-xl font-semibold text-stone-950">
            这个等级暂无听力材料
          </h2>
          <button
            type="button"
            onClick={() => setLevel("all")}
            className="mt-4 min-h-11 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500"
          >
            查看全部材料
          </button>
        </PremiumSurface>
      )}
    </main>
  );
}
