"use client";

import { useEffect, useState } from "react";
import type {
  LearningLevel,
  UserLearningPreference,
} from "@/lib/placement/types";
import { PremiumSurface } from "@/components/ui/premium-page";

const levels: Array<{ value: LearningLevel; label: string }> = [
  { value: "kana", label: "五十音基础" },
  { value: "n5", label: "JLPT N5" },
  { value: "n4", label: "JLPT N4" },
  { value: "n3", label: "JLPT N3" },
  { value: "n2", label: "JLPT N2" },
  { value: "n1", label: "JLPT N1" },
];

export function LearningPathSettings() {
  const [preference, setPreference] = useState<UserLearningPreference | null>(null);
  const [level, setLevel] = useState<LearningLevel>("kana");
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/learning-path", { cache: "no-store" });
      const result = (await response.json()) as {
        preference: UserLearningPreference | null;
        confirmations: Array<{ status: string }>;
      };
      setPreference(result.preference);
      setLevel(result.preference?.currentLevel ?? "kana");
      setPendingCount(
        result.confirmations.filter(
          (item) => item.status === "pending_confirmation",
        ).length,
      );
      setIsLoading(false);
    })();
  }, []);

  async function save() {
    setMessage(null);
    const response = await fetch("/api/learning-path", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level }),
    });
    const result = (await response.json()) as {
      preference?: UserLearningPreference;
      confirmations?: Array<{ status: string }>;
      error?: string;
    };
    if (!response.ok || !result.preference) {
      setMessage(result.error ?? "路线保存失败。");
      return;
    }
    setPreference(result.preference);
    setPendingCount(
      result.confirmations?.filter(
        (item) => item.status === "pending_confirmation",
      ).length ?? 0,
    );
    setMessage("学习路线已保存。已有的今日会话会继续完成，新路线从下一次创建会话时生效。");
  }

  if (isLoading) {
    return <div className="min-h-64 rounded-[28px] bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)] ring-1 ring-black/5" />;
  }

  return (
    <PremiumSurface>
      <dl className="grid gap-4 border-b border-stone-200 pb-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-stone-500">当前起始方式</dt>
          <dd className="mt-1 text-lg font-semibold text-stone-950">
            {preference?.startMode === "placement"
              ? "水平测评"
              : preference?.startMode === "manual"
                ? "手动选级"
                : "从零开始"}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-stone-500">待确认基础</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-stone-950">
            {pendingCount} 个主题
          </dd>
        </div>
      </dl>
      <div className="mt-5">
        <label htmlFor="learning-level" className="text-sm font-semibold text-stone-950">
          当前新课等级
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <select
            id="learning-level"
            value={level}
            onChange={(event) => setLevel(event.target.value as LearningLevel)}
            className="min-h-12 min-w-0 flex-1 rounded-2xl bg-stone-100 px-4 ring-1 ring-black/5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-600/25"
          >
            {levels.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void save()}
            className="min-h-12 rounded-full bg-red-600 px-6 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98]"
          >
            保存路线
          </button>
        </div>
        <p className="mt-3 text-pretty text-sm leading-6 text-stone-600">
          切换等级只改变以后安排的新课。到期复习、错题和已经积累的掌握度都会保留。
        </p>
        {message ? <p className="mt-3 text-sm font-medium text-red-800">{message}</p> : null}
      </div>
      <a
        href="/placement"
        className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-red-800"
      >
        重新参加水平测评
      </a>
    </PremiumSurface>
  );
}
