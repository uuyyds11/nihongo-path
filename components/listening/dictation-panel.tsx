"use client";

import { CheckCircle2, Send } from "lucide-react";
import React, { useRef, useState } from "react";
import type {
  DictationResult,
  ListeningProgressRecord,
} from "@/lib/listening/types";

export function DictationPanel({
  knowledgeItemId,
  onProgress,
}: {
  knowledgeItemId: string;
  onProgress(progress: ListeningProgressRecord): void;
}) {
  const [submitted, setSubmitted] = useState("");
  const [result, setResult] = useState<DictationResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const startedAt = useRef(Date.now());

  async function submit() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/listening/${knowledgeItemId}/dictation`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            submitted,
            responseTimeMs: Math.min(
              Date.now() - startedAt.current,
              3_600_000,
            ),
          }),
        },
      );
      const payload = (await response.json()) as {
        dictation?: DictationResult;
        progress?: ListeningProgressRecord;
        error?: string;
      };
      if (!response.ok || !payload.dictation || !payload.progress) {
        throw new Error(payload.error ?? "无法提交听写练习。");
      }
      setResult(payload.dictation);
      onProgress(payload.progress);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法提交听写练习。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-4">
      <label className="grid gap-2" htmlFor="listening-dictation">
        <span className="text-sm font-semibold text-stone-800">
          输入你听到的完整日文
        </span>
        <textarea
          id="listening-dictation"
          value={submitted}
          onChange={(event) => {
            setSubmitted(event.target.value);
            setResult(null);
          }}
          rows={4}
          lang="ja"
          placeholder="可以使用汉字或假名，标点和空格不影响评分。"
          className="w-full rounded-2xl bg-stone-100 px-4 py-3 leading-7 text-stone-950 outline-none ring-1 ring-black/5 placeholder:text-stone-500 focus:bg-white focus:ring-2 focus:ring-red-600/25"
        />
      </label>
      <button
        type="button"
        disabled={pending || !submitted.trim()}
        onClick={() => void submit()}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send aria-hidden="true" className="size-4" />
        {pending ? "正在评分" : "提交听写"}
      </button>
      {error ? (
        <p className="text-pretty text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {result ? (
        <div className="grid gap-3 border-t border-stone-300 pt-4">
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 font-semibold text-stone-950">
              <CheckCircle2 aria-hidden="true" className="size-5 text-red-700" />
              听写评分
            </span>
            <strong className="text-2xl tabular-nums text-stone-950">
              {Math.round(result.score * 100)}%
            </strong>
          </div>
          <p className="text-pretty leading-7 text-stone-700">{result.message}</p>
          <div className="border-t border-stone-200 pt-3">
            <p className="text-sm font-semibold text-stone-600">标准原文</p>
            <p lang="ja" className="mt-1 text-pretty text-lg leading-8 text-stone-950">
              {result.expected}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
