"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { BlindListeningStage } from "@/components/listening/blind-listening-stage";
import { IntensiveListeningStage } from "@/components/listening/intensive-listening-stage";
import { ListeningLessonSummary } from "@/components/listening/listening-lesson-summary";
import { ListeningStageProgress } from "@/components/listening/listening-stage-progress";
import { RetellingStage } from "@/components/listening/retelling-stage";
import { ShadowingStage } from "@/components/listening/shadowing-stage";
import type { PronunciationCoachDefinition } from "@/lib/curriculum/pronunciation-coach";
import { listeningLessonStages, type ListeningLessonAction, type ListeningLessonProgress, type ListeningLessonStage } from "@/lib/learning/listening-lesson";

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "保存失败，请重试。");
  return data;
}

export function ListeningLessonFlow({ coach, sessionId, taskId }: {
  coach: PronunciationCoachDefinition;
  sessionId?: string;
  taskId?: string;
}) {
  const router = useRouter();
  const startedAt = useRef(Date.now());
  const [progress, setProgress] = useState<ListeningLessonProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [reviewStage, setReviewStage] = useState<ListeningLessonStage | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const endpoint = `/api/listening/${coach.knowledgeItemId}`;

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setProgress(await readResponse<ListeningLessonProgress>(await fetch(endpoint)));
      setRetry(null);
    } catch (value) {
      setError(value instanceof Error ? value.message : "课程加载失败，请重试。");
      setRetry(() => () => void load());
    } finally {
      setBusy(false);
    }
  }, [endpoint]);

  useEffect(() => { void load(); }, [load]);

  async function postProgress(path: string, body: unknown, retryAction: () => void) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${endpoint}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setProgress(await readResponse<ListeningLessonProgress>(response));
      setRetry(null);
    } catch (value) {
      setError(value instanceof Error ? value.message : "保存失败，请重试。");
      setRetry(() => retryAction);
    } finally {
      setBusy(false);
    }
  }

  function act(action: ListeningLessonAction) {
    void postProgress("action", action, () => act(action));
  }

  function finishStage(stage: ListeningLessonStage) {
    void postProgress("complete-stage", { expectedStage: stage }, () => finishStage(stage));
  }

  async function assess(assessment: "steady" | "needs_practice") {
    setBusy(true);
    setError(null);
    try {
      await readResponse(await fetch(`${endpoint}/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assessment }) }));
      if (sessionId && taskId) {
        const response = await fetch("/api/session/answer", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": `listening-${sessionId}-${taskId}` }, body: JSON.stringify({ sessionId, taskId, submittedAnswer: assessment, responseTimeMs: Date.now() - startedAt.current }) });
        await readResponse(response);
        router.push("/today");
        router.refresh();
      } else {
        setSubmitted(true);
      }
    } catch (value) {
      setError(value instanceof Error ? value.message : "评价保存失败，请重试。");
      setRetry(() => () => void assess(assessment));
    } finally {
      setBusy(false);
    }
  }

  if (!progress) return <div className="grid min-h-72 place-items-center"><button type="button" disabled={busy} onClick={() => void load()} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700"><RefreshCw aria-hidden="true" className="size-4" />{busy ? "正在加载课程…" : "重新加载课程"}</button>{error ? <p className="text-sm text-red-800">{error}</p> : null}</div>;

  const displayStage = reviewStage ?? progress.currentStage;
  const state = progress.stageState;
  const phraseIds = coach.phrases.map((phrase) => phrase.id);
  const completedAudio = new Set([...(state.intensivePhraseIds ?? []), ...(state.bypassedAudioIds ?? [])]);
  const canComplete = displayStage === "blind_listen" ? Boolean(state.blindAudioCompleted || state.bypassedAudioIds?.includes(coach.normalAudioKey)) : displayStage === "intensive_listen" ? phraseIds.every((id) => completedAudio.has(id)) : displayStage === "shadowing" ? phraseIds.every((id) => state.shadowedPhraseIds?.includes(id)) : displayStage === "retell" ? state.retellingCompleted === true : false;
  const isReview = progress.currentStage === "completed" && reviewStage !== null;
  const unmet = displayStage === "blind_listen" ? "完整播放一次音频后即可继续" : displayStage === "intensive_listen" ? "听完每个短句后即可继续" : displayStage === "shadowing" ? "逐句标记跟读后即可继续" : "完成一次复述后即可继续";

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <header><p className="text-sm font-semibold text-red-800">N5 听说训练</p><h1 className="mt-2 text-balance text-3xl font-semibold text-stone-950">{coach.meaning}</h1></header>
      <ListeningStageProgress currentStage={progress.currentStage} reviewStage={reviewStage} onReview={progress.currentStage === "completed" ? setReviewStage : undefined} />
      <div className="min-h-[460px] py-2">
        {displayStage === "blind_listen" ? <BlindListeningStage coach={coach} completed={Boolean(state.blindAudioCompleted || state.bypassedAudioIds?.includes(coach.normalAudioKey))} busy={busy || isReview} onAudioCompleted={() => act({ type: "audio_completed", stage: "blind_listen", audioId: coach.normalAudioKey })} onAudioError={() => undefined} onBypass={() => act({ type: "audio_bypassed", stage: "blind_listen", audioId: coach.normalAudioKey, playbackError: true })} /> : null}
        {displayStage === "intensive_listen" ? <IntensiveListeningStage coach={coach} selectedIndex={progress.currentPhraseIndex} heardPhraseIds={state.intensivePhraseIds ?? []} bypassedAudioIds={state.bypassedAudioIds ?? []} busy={busy || isReview} onSelect={(phraseId) => act({ type: "phrase_selected", stage: "intensive_listen", phraseId })} onAudioCompleted={(audioId) => act({ type: "audio_completed", stage: "intensive_listen", audioId })} onBypass={(audioId) => act({ type: "audio_bypassed", stage: "intensive_listen", audioId, playbackError: true })} /> : null}
        {displayStage === "shadowing" ? <ShadowingStage coach={coach} selectedIndex={progress.currentPhraseIndex} shadowedPhraseIds={state.shadowedPhraseIds ?? []} busy={busy || isReview} onSelect={(phraseId) => act({ type: "phrase_selected", stage: "shadowing", phraseId })} onShadowed={(phraseId) => act({ type: "phrase_shadowed", stage: "shadowing", phraseId })} /> : null}
        {displayStage === "retell" ? <RetellingStage coach={coach} originalRevealed={Boolean(state.originalRevealed)} retellingCompleted={Boolean(state.retellingCompleted)} busy={busy || isReview} onReveal={() => act({ type: "original_revealed", stage: "retell" })} onRetellingCompleted={() => act({ type: "retelling_completed", stage: "retell" })} /> : null}
        {displayStage === "completed" ? <ListeningLessonSummary coach={coach} busy={busy} hasSessionContext={Boolean(sessionId && taskId)} submitted={submitted} onAssess={(value) => void assess(value)} onReview={() => setReviewStage("blind_listen")} /> : null}
      </div>
      {error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-900"><span>{error}</span>{retry ? <button type="button" disabled={busy} onClick={retry} className="min-h-11 font-semibold underline underline-offset-4">重试保存</button> : null}</div> : null}
      {displayStage !== "completed" ? <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-[#fafaf8]/95 py-4 backdrop-blur-sm pb-[max(1rem,env(safe-area-inset-bottom))]">{isReview ? <button type="button" onClick={() => setReviewStage(null)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-700"><ArrowLeft aria-hidden="true" className="size-4" />返回总结</button> : <p className="text-pretty text-sm text-stone-600">{canComplete ? "本阶段已完成，可以继续" : unmet}</p>} {!isReview ? <button type="button" disabled={busy || !canComplete} title={!canComplete ? unmet : undefined} onClick={() => finishStage(displayStage)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-red-700 px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">进入下一阶段<ArrowRight aria-hidden="true" className="size-4" /></button> : null}</footer> : null}
    </div>
  );
}
