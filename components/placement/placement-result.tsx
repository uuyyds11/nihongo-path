"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type {
  PlacementResult as Result,
  UserLearningPreference,
} from "@/lib/placement/types";

const levelLabels = {
  kana: "五十音",
  n5: "JLPT N5",
  n4: "JLPT N4",
  n3: "JLPT N3",
  n2: "JLPT N2",
  n1: "JLPT N1",
};
const skillLabels = {
  kana: "假名",
  vocabulary: "词汇",
  kanji: "汉字",
  grammar: "语法",
  reading: "阅读",
};

export function PlacementResult() {
  const params = useSearchParams();
  const attemptId = params.get("attemptId");
  const [result, setResult] = useState<Result | null>(null);
  const [preference, setPreference] = useState<UserLearningPreference | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) {
      setError("缺少测评记录。");
      return;
    }
    void (async () => {
      const response = await fetch("/api/placement/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      });
      const payload = (await response.json()) as {
        result?: Result;
        preference?: UserLearningPreference;
        error?: string;
      };
      if (!response.ok || !payload.result || !payload.preference) {
        setError(payload.error ?? "测评结果生成失败。");
        return;
      }
      setResult(payload.result);
      setPreference(payload.preference);
    })();
  }, [attemptId]);

  if (error) return <p className="text-sm font-medium text-red-800">{error}</p>;
  if (!result || !preference) {
    return <div className="min-h-80 rounded-lg border border-stone-300 bg-stone-50" />;
  }

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <p className="text-sm font-semibold text-red-800">推荐起点</p>
      <h2 className="mt-2 text-balance text-3xl font-semibold text-stone-950">
        {levelLabels[result.recommendedLevel]}
      </h2>
      <p className="mt-3 text-pretty leading-7 text-stone-600">
        这是适合开始学习的难度，不代表已经通过该等级。较早内容将通过少量抽查逐步确认。
      </p>
      <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
        {result.skills.map((skill) => (
          <div key={skill.skill} className="flex min-h-12 items-center justify-between gap-4 py-3">
            <span className="text-sm font-medium text-stone-700">
              {skillLabels[skill.skill]}
            </span>
            <span className="text-sm tabular-nums text-stone-600">
              {levelLabels[skill.highestStableLevel]} · {skill.correctCount}/{skill.answeredCount}
            </span>
          </div>
        ))}
      </div>
      <a
        href="/today"
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800"
      >
        按推荐开始学习
      </a>
    </section>
  );
}
