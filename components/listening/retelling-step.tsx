"use client";

import { Eye, Mic } from "lucide-react";
import React, { useState } from "react";
import { OutputPromptCard } from "@/components/output/output-prompt-card";
import { OutputSelfRating } from "@/components/output/output-self-rating";
import { OutputSubmissionPanel } from "@/components/output/output-submission-panel";
import { retellingSupportForStage } from "@/lib/listening/loop-schedule";
import type { ListeningLoopStage } from "@/lib/listening/types";
import type {
  OutputProgressRecord,
  OutputWorkspaceData,
} from "@/lib/output/types";

export function RetellingStep({
  initialTask,
  stage,
  onComplete,
}: {
  initialTask: OutputWorkspaceData;
  stage: ListeningLoopStage;
  onComplete(): Promise<void>;
}) {
  // 支架策略只改变当前复习阶的展示，不修改原始输出任务。
  // 因此独立的输出实验室仍保持原有关键词和参考答案行为。
  const policy = retellingSupportForStage(stage);
  const [progress, setProgress] = useState(initialTask.progress);
  const [keywordsVisible, setKeywordsVisible] = useState(policy.showKeywords);
  const [submitted, setSubmitted] = useState(false);
  const task = {
    ...initialTask,
    progress,
    keywords: keywordsVisible ? initialTask.keywords : [],
  };

  function updateProgress(next: OutputProgressRecord) {
    setProgress(next);
  }

  return (
    <div className="grid gap-5">
      <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
          <Mic aria-hidden="true" className="size-4" />
          从听懂过渡到主动表达
        </p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
          用自己的话复述
        </h2>
        <p className="mt-2 max-w-[66ch] text-pretty leading-7 text-stone-600">
          先口头说一遍，再写下最想保留的表达。越接近 D28，系统提供的支架越少。
        </p>
        {!keywordsVisible && policy.allowKeywordReveal ? (
          <button
            type="button"
            onClick={() => setKeywordsVisible(true)}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200"
          >
            <Eye aria-hidden="true" className="size-4" />
            显示关键词支架
          </button>
        ) : null}
      </section>

      <OutputPromptCard task={task} />
      <OutputSubmissionPanel
        task={task}
        onProgress={updateProgress}
        onSubmitted={() => setSubmitted(true)}
        sampleRevealMode={policy.sampleAfterSubmit ? "after_submit" : "always"}
      />
      {submitted ? (
        <OutputSelfRating
          task={task}
          onProgress={updateProgress}
          onCompleted={() => void onComplete()}
        />
      ) : (
        <p className="rounded-2xl bg-stone-100 px-4 py-3 text-pretty text-sm leading-6 text-stone-600 ring-1 ring-black/5">
          提交一次复述后，再完成本阶自评。
        </p>
      )}
    </div>
  );
}
