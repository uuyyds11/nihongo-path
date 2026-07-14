"use client";

import { CheckCircle2, Eye, Send } from "lucide-react";
import React, { useRef, useState } from "react";
import type {
  OutputEvaluationResult,
  OutputProgressRecord,
  OutputWorkspaceData,
} from "@/lib/output/types";
import { PremiumSurface } from "@/components/ui/premium-page";

export function OutputSubmissionPanel({
  task,
  onProgress,
  onSubmitted,
  sampleRevealMode = "always",
}: {
  task: OutputWorkspaceData;
  onProgress(progress: OutputProgressRecord): void;
  onSubmitted?(): void;
  sampleRevealMode?: "always" | "after_submit";
}) {
  const [submitted, setSubmitted] = useState("");
  const [result, setResult] = useState<OutputEvaluationResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sampleVisible, setSampleVisible] = useState(false);
  const startedAt = useRef(Date.now());

  async function revealSample() {
    setSampleVisible(true);
    try {
      const response = await fetch(`/api/output/${task.id}/event`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ eventType: "reveal_sample" }),
      });
      const payload = (await response.json()) as { progress?: OutputProgressRecord };
      if (response.ok && payload.progress) onProgress(payload.progress);
    } catch {
      // Revealing the sample remains useful even if the event cannot be stored.
    }
  }

  async function submit() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/output/${task.id}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          submitted,
          responseTimeMs: Math.min(Date.now() - startedAt.current, 3_600_000),
        }),
      });
      const payload = (await response.json()) as {
        evaluation?: OutputEvaluationResult;
        progress?: OutputProgressRecord;
        error?: string;
      };
      if (!response.ok || !payload.evaluation || !payload.progress) {
        throw new Error(payload.error ?? "无法提交输出练习。");
      }
      setResult(payload.evaluation);
      onProgress(payload.progress);
      onSubmitted?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法提交输出练习。");
    } finally {
      setPending(false);
    }
  }

  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-balance text-xl font-semibold text-stone-950">组织输出</h2>
          <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
            先尽量自己组织，再决定要不要看参考答案。
          </p>
        </div>
        {sampleRevealMode === "always" || result ? (
          <button
            type="button"
            onClick={() => void revealSample()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200"
          >
            <Eye aria-hidden="true" className="size-4" />
            查看参考
          </button>
        ) : null}
      </div>

      <textarea
        value={submitted}
        onChange={(event) => setSubmitted(event.target.value)}
        rows={6}
        placeholder="先写一个最短可用表达，再慢慢补完整。"
        className="w-full rounded-2xl bg-stone-100 px-4 py-3 text-sm leading-7 text-stone-950 outline-none ring-1 ring-black/5 placeholder:text-stone-400 focus:bg-white focus:ring-2 focus:ring-red-600/25"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || submitted.trim().length === 0}
          onClick={() => void submit()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          <Send aria-hidden="true" className="size-4" />
          提交输出
        </button>
        <span className="text-sm text-stone-500">
          最少先写到 {task.taskType === "micro_writing" ? "2-4 句" : "一句完整表达"}。
        </span>
      </div>

      {result ? (
        <div className="grid gap-3 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
            <CheckCircle2 aria-hidden="true" className="size-4 text-red-700" />
            本轮反馈
          </div>
          <p className="text-pretty text-sm leading-6 text-stone-700">{result.message}</p>
          <p className="text-sm text-stone-600">
            命中关键词：
            {result.matchedKeywords.length > 0 ? result.matchedKeywords.join(" / ") : "暂未命中"}
          </p>
        </div>
      ) : null}

      {sampleVisible ? (
        <div className="grid gap-2 rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5">
          <p className="text-sm font-semibold text-stone-900">参考表达</p>
          <p className="text-pretty text-sm leading-7 text-stone-700">{task.sampleAnswer}</p>
        </div>
      ) : null}

      {error ? (
        <p className="text-pretty text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      </div>
    </PremiumSurface>
  );
}
