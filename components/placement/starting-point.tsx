"use client";

import { ArrowRight, ClipboardCheck, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { LearningLevel } from "@/lib/placement/types";

const levelOptions: Array<{ value: LearningLevel; label: string }> = [
  { value: "n5", label: "JLPT N5" },
  { value: "n4", label: "JLPT N4" },
  { value: "n3", label: "JLPT N3" },
  { value: "n2", label: "JLPT N2" },
  { value: "n1", label: "JLPT N1" },
];

export function StartingPoint() {
  const [level, setLevel] = useState<LearningLevel>("n5");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(selectedLevel: LearningLevel) {
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/learning-path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level: selectedLevel }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "学习起点保存失败。");
      window.location.assign("/today");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "学习起点保存失败。",
      );
      setIsSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-red-800">选择学习起点</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
          先找到适合你的第一步。
        </h2>
        <p className="mt-2 text-pretty leading-7 text-stone-600">
          测评大约五分钟。直接选级也可以，较早等级会保留为少量基础抽查，不会被自动算作掌握。
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link
          href="/placement"
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          <ClipboardCheck aria-hidden="true" className="size-4" />
          开始水平测评
        </Link>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void save("kana")}
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60"
        >
          <GraduationCap aria-hidden="true" className="size-4" />
          从五十音开始
        </button>
      </div>

      <div className="mt-5 border-t border-stone-200 pt-5">
        <label htmlFor="starting-level" className="text-sm font-semibold text-stone-950">
          我知道自己的等级
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <select
            id="starting-level"
            value={level}
            disabled={isSaving}
            onChange={(event) => setLevel(event.target.value as LearningLevel)}
            className="min-h-12 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-stone-950 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
          >
            {levelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void save(level)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-red-700 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60"
          >
            使用这个等级
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-red-800">{error}</p> : null}
    </section>
  );
}
