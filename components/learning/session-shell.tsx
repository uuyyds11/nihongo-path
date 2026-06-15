"use client";

import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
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
      <section className="grid min-h-80 place-items-center rounded-lg border border-stone-300 bg-stone-50 p-6 text-center">
        <div className="max-w-md">
          <AlertCircle aria-hidden="true" className="mx-auto size-8 text-red-800" strokeWidth={1.8} />
          <h2 className="mt-3 text-balance text-xl font-semibold text-stone-950">暂时无法开始学习</h2>
          <p className="mt-2 text-pretty text-sm leading-6 text-stone-600">{error}</p>
          <button
            type="button"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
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

  return (
    <section className="overflow-hidden rounded-lg border border-stone-300 bg-stone-50">
      <header className="border-b border-stone-200 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-red-800">
              {task ? segmentLabels[task.segment] : "今日学习"}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {session?.targetMinutes ?? 15} 分钟计划
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold tabular-nums text-stone-950">
              {Math.min(completedCount + 1, totalCount)} / {totalCount}
            </p>
            <p className="mt-1 text-sm text-stone-600">当前进度</p>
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
            style={{
              width: `${totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%`,
            }}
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
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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
          <div className="grid min-h-64 place-items-center text-center">
            <p className="text-sm text-stone-600">正在整理今天的学习总结...</p>
          </div>
        )}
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
      className="overflow-hidden rounded-lg border border-stone-300 bg-stone-50"
      aria-label="正在加载今日学习"
    >
      <div className="border-b border-stone-200 px-5 py-5 sm:px-6">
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
