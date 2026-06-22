"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { OutputPromptCard } from "@/components/output/output-prompt-card";
import { OutputSelfRating } from "@/components/output/output-self-rating";
import { OutputSubmissionPanel } from "@/components/output/output-submission-panel";
import type {
  OutputProgressRecord,
  OutputWorkspaceData,
} from "@/lib/output/types";
import { PremiumMetric, PremiumPageHero } from "@/components/ui/premium-page";
import { Mic } from "lucide-react";

export function OutputWorkspace({
  initialData,
}: {
  initialData: OutputWorkspaceData;
}) {
  const [progress, setProgress] = useState(initialData.progress);

  async function completeSession(nextProgress: OutputProgressRecord) {
    setProgress(nextProgress);
    try {
      const response = await fetch(`/api/output/${initialData.id}/event`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ eventType: "complete_session" }),
      });
      const payload = (await response.json()) as { progress?: OutputProgressRecord };
      if (response.ok && payload.progress) setProgress(payload.progress);
    } catch {
      // Self rating already stored its own evidence.
    }
  }

  return (
    <main className="grid max-w-5xl gap-7 overflow-x-hidden">
      <div>
        <Link
          href="/output"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700 hover:text-red-800"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          返回输出实验室
        </Link>
      </div>
      <PremiumPageHero eyebrow={initialData.taskType === "retell" ? "听后复述" : initialData.taskType === "sentence_build" ? "关键词造句" : "短写作"} title={initialData.title} description={initialData.scenario} icon={Mic} compact aside={<div className="grid grid-cols-2 gap-2"><PremiumMetric label="练习次数" value={progress.practiceCount} /><PremiumMetric label="当前状态" value={progress.status === "steady" ? "稳了" : progress.status === "needs_practice" ? "待加强" : progress.status === "learning" ? "进行中" : "未开始"} /></div>} />

      <OutputPromptCard task={{ ...initialData, progress }} />
      <OutputSubmissionPanel
        task={{ ...initialData, progress }}
        onProgress={setProgress}
      />
      <OutputSelfRating
        task={{ ...initialData, progress }}
        onProgress={(nextProgress) => void completeSession(nextProgress)}
      />

      <footer className="flex flex-col gap-3 border-t border-stone-300 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-pretty text-sm leading-6 text-stone-600">
          已完成 {progress.completionCount} 次完整输出训练，最近一次状态为 {progress.status}。
        </p>
        {initialData.nextTaskId ? (
          <Link
            href={`/output/${initialData.nextTaskId}`}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500"
          >
            下一个任务
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <Link
            href="/output"
            className="inline-flex min-h-11 w-fit items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800"
          >
            返回任务列表
          </Link>
        )}
      </footer>
    </main>
  );
}
