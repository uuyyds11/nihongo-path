"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  PlacementAttemptRecord,
  PlacementQuestion,
} from "@/lib/placement/types";

interface PlacementPayload {
  attempt: PlacementAttemptRecord;
  question: PlacementQuestion | null;
  answeredCount: number;
  maximumCount: number;
}

const skillLabels = {
  kana: "假名",
  vocabulary: "词汇",
  kanji: "汉字",
  grammar: "语法",
  reading: "阅读",
};

export function PlacementFlow() {
  const router = useRouter();
  const [data, setData] = useState<PlacementPayload | null>(null);
  const [answer, setAnswer] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/placement", { cache: "no-store" });
      const result = (await response.json()) as PlacementPayload & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "测评加载失败。");
      setData(result);
      startedAt.current = Date.now();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "测评加载失败。");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (data && !data.question) {
      router.replace(
        `/placement/result?attemptId=${encodeURIComponent(data.attempt.id)}`,
      );
    }
  }, [data, router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!data?.question || !answer.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/placement/answer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          attemptId: data.attempt.id,
          questionTemplateId: data.question.questionTemplateId,
          submittedAnswer: answer,
          uncertain,
          responseTimeMs: Date.now() - startedAt.current,
        }),
      });
      const result = (await response.json()) as Omit<PlacementPayload, "attempt"> & {
        completed: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "答案提交失败。");
      if (result.completed) {
        router.push(`/placement/result?attemptId=${encodeURIComponent(data.attempt.id)}`);
        return;
      }
      setData({
        ...data,
        question: result.question,
        answeredCount: result.answeredCount,
        maximumCount: result.maximumCount,
      });
      setAnswer("");
      setUncertain(false);
      startedAt.current = Date.now();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "答案提交失败。");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <div className="min-h-80 rounded-lg border border-stone-300 bg-stone-50" />;
  }
  if (!data || error && !data) {
    return (
      <section className="rounded-lg border border-stone-300 bg-stone-50 p-6">
        <p className="text-sm font-medium text-red-800">{error ?? "测评加载失败。"}</p>
        <button className="mt-4 min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white" onClick={() => void load()}>
          重新加载
        </button>
      </section>
    );
  }
  if (!data.question) {
    return <div className="min-h-80 rounded-lg border border-stone-300 bg-stone-50" />;
  }

  const display =
    String(
      data.question.prompt.instruction ??
        data.question.prompt.text ??
        data.question.prompt.hiragana ??
        data.question.prompt.japanese ??
        "请根据题目输入答案",
    );

  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-red-800">
          {skillLabels[data.question.skill]}
        </span>
        <span className="text-sm tabular-nums text-stone-500">
          已完成 {data.answeredCount} 题，最多 {data.maximumCount} 题
        </span>
      </div>
      <form className="mt-5 grid gap-5" onSubmit={(event) => void submit(event)}>
        <div className="grid min-h-44 place-items-center rounded-lg bg-white px-5 py-8 text-center shadow-sm">
          <h2 className="max-w-2xl break-words text-balance text-2xl font-semibold leading-snug text-stone-950 sm:text-3xl">
            {display}
          </h2>
        </div>
        <label className="grid gap-2 text-sm font-semibold text-stone-950">
          你的答案
          <input
            autoFocus
            value={answer}
            disabled={isSubmitting}
            onChange={(event) => setAnswer(event.target.value)}
            className="min-h-12 rounded-lg border border-stone-300 bg-white px-4 text-base font-normal outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
          />
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={uncertain}
            onChange={(event) => setUncertain(event.target.checked)}
            className="size-4 accent-red-700"
          />
          这道题我是猜的或不确定
        </label>
        {error ? <p className="text-sm font-medium text-red-800">{error}</p> : null}
        <button
          type="submit"
          disabled={!answer.trim() || isSubmitting}
          className="min-h-12 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
        >
          {isSubmitting ? "正在提交..." : "提交并继续"}
        </button>
      </form>
    </section>
  );
}
