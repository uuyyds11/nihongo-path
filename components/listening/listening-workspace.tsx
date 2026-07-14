"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Headphones } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { BlindListeningStep } from "@/components/listening/blind-listening-step";
import { IntensiveListeningStep } from "@/components/listening/intensive-listening-step";
import { ListeningLoopStepper } from "@/components/listening/listening-loop-stepper";
import { RetellingStep } from "@/components/listening/retelling-step";
import { ShadowingPanel } from "@/components/listening/shadowing-panel";
import { PremiumMetric, PremiumPageHero, PremiumSurface } from "@/components/ui/premium-page";
import { buildListeningLoopView } from "@/lib/listening/loop-schedule";
import type {
  ListeningDifficultyRating,
  ListeningLoopAction,
  ListeningProgressRecord,
  ListeningWorkspaceData,
} from "@/lib/listening/types";

export function ListeningWorkspace({
  initialData,
}: {
  initialData: ListeningWorkspaceData;
}) {
  const [data, setData] = useState(initialData);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // 播放、听写和跟读接口都会返回同一条 listening_progress。
  // 每次都从服务端记录重建闭环视图，避免客户端自行猜测阶段。
  function updateListeningProgress(progress: ListeningProgressRecord) {
    setData((current) => ({
      ...current,
      progress,
      loop: buildListeningLoopView(progress, new Date()),
    }));
  }

  async function applyLoopAction(
    action: ListeningLoopAction,
    value?: unknown,
  ): Promise<void> {
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/listening/${data.knowledgeItemId}/loop`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({ action, value }),
        },
      );
      const payload = (await response.json()) as {
        progress?: ListeningProgressRecord;
        error?: string;
      };
      if (!response.ok || !payload.progress) {
        throw new Error(payload.error ?? "训练进度保存失败。");
      }
      updateListeningProgress(payload.progress);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "训练进度保存失败。");
    } finally {
      setPending(false);
    }
  }

  const loop = data.loop;

  return (
    <main className="grid max-w-5xl gap-6 overflow-x-hidden">
      <Link
        href="/listening"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-stone-700 hover:text-red-800"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        返回听力材料
      </Link>

      <PremiumPageHero
        eyebrow={`${data.level.toUpperCase()} · ${data.topicTitle}`}
        title={data.title}
        description={data.focus}
        icon={Headphones}
        compact
        aside={
          <div className="grid grid-cols-2 gap-2">
            <PremiumMetric label="当前阶段" value={`${loop.stageNumber}/8`} />
            <PremiumMetric
              label="最佳听写"
              value={`${Math.round(data.progress.dictationBestScore * 100)}%`}
            />
          </div>
        }
      />

      <ListeningLoopStepper loop={loop} />

      {error ? (
        <p
          className="rounded-2xl bg-red-50 px-4 py-3 text-pretty text-sm font-medium text-red-900 ring-1 ring-red-100"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {loop.status === "scheduled" && !loop.isDue ? (
        <ScheduledSummary data={data} />
      ) : loop.status === "passed" ? (
        <PassedSummary data={data} />
      ) : loop.phase === "blind_listening" ? (
        <BlindListeningStep
          data={data}
          pending={pending}
          onStart={() => applyLoopAction("start_stage")}
          onDifficulty={(rating: ListeningDifficultyRating) =>
            applyLoopAction("set_difficulty", rating)
          }
          onAdvance={() => applyLoopAction("advance_phase")}
          onProgress={updateListeningProgress}
        />
      ) : loop.phase === "intensive_listening" ? (
        <IntensiveListeningStep
          data={data}
          pending={pending}
          onSentence={(index) => applyLoopAction("set_sentence", index)}
          onAdvance={() => applyLoopAction("advance_phase")}
          onProgress={updateListeningProgress}
        />
      ) : loop.phase === "shadowing" ? (
        <PremiumSurface>
          <div className="grid gap-5">
            <div>
              <h2 className="text-balance text-2xl font-semibold text-stone-950">
                跟读并回听
              </h2>
              <p className="mt-2 text-pretty leading-7 text-stone-600">
                模仿节奏和停顿，对照自己的录音后完成自评，系统会自动进入复述。
              </p>
            </div>
            <ShadowingPanel
              knowledgeItemId={data.knowledgeItemId}
              audioPath={data.audioPath}
              onProgress={updateListeningProgress}
              onCompleted={() => void applyLoopAction("advance_phase")}
            />
          </div>
        </PremiumSurface>
      ) : (
        <RetellingStep
          key={`${loop.stage}-${data.retellingTask.id}`}
          initialTask={data.retellingTask}
          stage={loop.stage}
          onComplete={() => applyLoopAction("advance_phase")}
        />
      )}

      <footer className="flex flex-col gap-3 border-t border-stone-300 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-pretty text-sm leading-6 text-stone-600">
          阶段和句子位置会自动保存，可以随时回来继续。
        </p>
        {loop.status === "passed" && data.nextTrackId ? (
          <Link
            href={`/listening/${data.nextTrackId}`}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500"
          >
            下一段听力
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <Link
            href="/listening"
            className="inline-flex min-h-11 w-fit items-center rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 hover:bg-stone-200"
          >
            返回材料列表
          </Link>
        )}
      </footer>
    </main>
  );
}

function ScheduledSummary({ data }: { data: ListeningWorkspaceData }) {
  const dueAt = data.loop.dueAt
    ? new Intl.DateTimeFormat("zh-CN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(data.loop.dueAt))
    : "等待安排";
  return (
    <PremiumSurface>
      <div className="grid min-h-64 place-items-center text-center">
        <div className="max-w-lg">
          <Clock3 aria-hidden="true" className="mx-auto size-10 text-red-700" />
          <h2 className="mt-4 text-balance text-2xl font-semibold text-stone-950">
            下一阶已经安排
          </h2>
          <p className="mt-2 text-pretty leading-7 text-stone-600">
            本阶训练已保存。下一阶将在 {dueAt} 到期，届时会优先出现在今日学习中。
          </p>
        </div>
      </div>
    </PremiumSurface>
  );
}

function PassedSummary({ data }: { data: ListeningWorkspaceData }) {
  return (
    <PremiumSurface>
      <div className="grid min-h-64 place-items-center text-center">
        <div className="max-w-lg">
          <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-emerald-700" />
          <h2 className="mt-4 text-balance text-2xl font-semibold text-stone-950">
            D28 通关
          </h2>
          <p className="mt-2 text-pretty leading-7 text-stone-600">
            你已经完成「{data.title}」的八阶听说闭环。这段材料不会再自动排期。
          </p>
        </div>
      </div>
    </PremiumSurface>
  );
}
