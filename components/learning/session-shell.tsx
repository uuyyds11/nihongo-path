"use client";

import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import { AnswerFeedback } from "@/components/learning/answer-feedback";
import { SessionQuestionCard } from "@/components/learning/session-question-card";
import { SessionSummary } from "@/components/learning/session-summary";
import type {
  AnswerFeedbackRecord,
  SessionSummaryRecord,
  SessionTaskRecord,
  StudySessionRecord,
} from "@/lib/learning/core-types";

interface SessionShellProps {
  session: StudySessionRecord | null;
  task: SessionTaskRecord | null;
  feedback: AnswerFeedbackRecord | null;
  summary: SessionSummaryRecord | null;
  completedCount: number;
  totalCount: number;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  onRetryLoad: () => Promise<void>;
  onSubmitAnswer: (answer: string, responseTimeMs: number) => Promise<void>;
  onContinue: () => Promise<void>;
}

const segmentLabels: Record<SessionTaskRecord["segment"], string> = {
  warmup: "复习热身",
  confirmation: "基础抽查",
  lesson: "今日新内容",
  reinforcement: "巩固练习",
  retry: "再练一次",
  summary: "学习总结",
};

const segmentDescriptions: Record<SessionTaskRecord["segment"], string> = {
  warmup: "先把快忘的内容重新唤醒。",
  confirmation: "确认基础读音和假名是否稳定。",
  lesson: "推进今天的新知识。",
  reinforcement: "把刚学内容换题型再巩固。",
  retry: "针对刚才不稳的地方再练一次。",
  summary: "整理今天的结果。",
};

export function SessionShell({
  session,
  task,
  feedback,
  summary,
  completedCount,
  totalCount,
  isLoading,
  isSubmitting,
  error,
  onRetryLoad,
  onSubmitAnswer,
  onContinue,
}: SessionShellProps) {
  if (isLoading) {
    return <SessionSkeleton />;
  }

  if (!session && error) {
    return (
      <section className="grid min-h-80 place-items-center rounded-[30px] bg-red-50 p-6 text-center ring-1 ring-red-100">
        <div className="max-w-md">
          <AlertCircle aria-hidden="true" className="mx-auto size-8 text-red-800" strokeWidth={1.8} />
          <h2 className="mt-3 text-balance text-xl font-semibold text-stone-950">暂时无法开始学习</h2>
          <p className="mt-2 text-pretty text-sm leading-6 text-stone-600">{error}</p>
          <button
            type="button"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-red-500 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            onClick={() => void onRetryLoad()}
          >
            <RefreshCw aria-hidden="true" className="size-4" strokeWidth={1.8} />
            重新加载
          </button>
        </div>
      </section>
    );
  }

  if (summary) {
    return <SessionSummary summary={summary} targetMinutes={session?.targetMinutes ?? 15} />;
  }

  const currentStep = Math.min(completedCount + (feedback ? 0 : 1), totalCount || 1);
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <section className="overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]">
      <div className="overflow-hidden rounded-[28px] bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
      <header className="border-b border-black/5 bg-stone-50/80 px-5 py-5 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <span className="grid size-5 place-items-center rounded-full bg-red-100 text-[11px] tabular-nums text-red-900">
                {currentStep}
              </span>
              {task ? segmentLabels[task.segment] : "今日学习"}
            </p>
            <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
              {task ? segmentDescriptions[task.segment] : "正在整理今日学习内容"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              当前计划 {session?.targetMinutes ?? 15} 分钟。答完这题后，系统会按表现决定下一步。
            </p>
          </div>
          <div className="rounded-[22px] bg-white px-4 py-3 shadow-[0_12px_32px_rgba(15,23,42,0.06)] ring-1 ring-black/5 lg:min-w-44">
            <p className="text-xs font-semibold uppercase text-stone-500">当前进度</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-950">
              {completedCount}
              <span className="text-base font-medium text-stone-500"> / {totalCount}</span>
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm text-stone-600">
              <CheckCircle2 aria-hidden="true" className="size-4 text-green-700" strokeWidth={1.8} />
              已完成题目
            </p>
          </div>
        </div>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-stone-200"
          role="progressbar"
          aria-label="今日学习进度"
          aria-valuemin={0}
          aria-valuemax={Math.max(totalCount, 1)}
          aria-valuenow={completedCount}
        >
          <div
            className="h-full rounded-full bg-red-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <div className="p-5 sm:p-6">
        {feedback ? (
          <div className="grid gap-5">
            <AnswerFeedback feedback={feedback} />
            {error ? <InlineError message={error} /> : null}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSubmitting}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-red-500 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => void onContinue()}
              >
                {isSubmitting ? "正在整理..." : "继续学习"}
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        ) : task ? (
          <div className="grid gap-4">
            <SessionQuestionCard
              key={task.id}
              task={task}
              disabled={isSubmitting}
              onSubmit={onSubmitAnswer}
            />
            {error ? <InlineError message={error} /> : null}
          </div>
        ) : (
          <div className="grid min-h-64 place-items-center rounded-lg bg-stone-50 text-center">
            <p className="text-sm text-stone-600">正在整理今天的学习总结...</p>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-pretty text-sm font-medium text-red-900">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} />
      {message}
    </p>
  );
}

function SessionSkeleton() {
  return (
    <section
      className="overflow-hidden rounded-[30px] bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)] ring-1 ring-black/5"
      aria-label="正在加载今日学习"
    >
      <div className="border-b border-stone-200 bg-stone-50 px-5 py-5 sm:px-6">
        <div className="h-4 w-24 rounded bg-stone-200" />
        <div className="mt-3 h-2 w-full rounded-full bg-stone-200" />
      </div>
      <div className="grid min-h-80 content-center gap-4 p-5 sm:p-6">
        <div className="h-5 w-32 rounded bg-stone-200" />
        <div className="h-16 w-48 rounded bg-stone-200" />
        <div className="h-12 w-full rounded bg-stone-200" />
      </div>
    </section>
  );
}
