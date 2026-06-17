"use client";

import { ArrowRight, Keyboard, Lightbulb, Volume2 } from "lucide-react";
import React, { FormEvent, useMemo, useRef, useState } from "react";
import { PronunciationCoach } from "@/components/pronunciation/pronunciation-coach";
import { getPronunciationCoach } from "@/lib/curriculum/pronunciation-coach";
import type { SessionTaskRecord } from "@/lib/learning/core-types";

interface SessionQuestionCardProps {
  task: SessionTaskRecord;
  disabled: boolean;
  onSubmit: (answer: string, responseTimeMs: number) => Promise<void>;
}

const questionTypeLabels: Record<NonNullable<SessionTaskRecord["questionType"]>, string> = {
  multiple_choice: "选择正确答案",
  typed_recall: "输入罗马音",
  kana_spelling: "输入假名",
  sentence_order: "排列句子",
  grammar_gap: "补全句子",
  kanji_reading: "输入读音",
  audio_choice: "根据读音作答",
  kana_pair: "输入对应片假名",
  speaking_self_rating: "口语自评",
};

export function SessionQuestionCard({
  task,
  disabled,
  onSubmit,
}: SessionQuestionCardProps) {
  const [answer, setAnswer] = useState("");
  const startedAt = useRef(Date.now());
  const prompt = useMemo(() => readPrompt(task), [task]);
  const pronunciationCoach =
    task.questionType === "speaking_self_rating" && task.knowledgeItemId
      ? getPronunciationCoach(task.knowledgeItemId)
      : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = answer.trim();

    if (!normalized || disabled) {
      return;
    }

    await onSubmit(normalized, Date.now() - startedAt.current);
  }

  if (pronunciationCoach) {
    return (
      <PronunciationCoach
        coach={pronunciationCoach}
        disabled={disabled}
        onAssess={(assessment) =>
          onSubmit(assessment, Date.now() - startedAt.current)
        }
      />
    );
  }

  return (
    <form className="grid gap-6" onSubmit={(event) => void submit(event)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-stone-600">
            {task.questionType ? questionTypeLabels[task.questionType] : "回答问题"}
          </p>
          <h2 className="mt-3 text-balance text-2xl font-semibold leading-snug text-stone-950 sm:text-3xl">
            {prompt.instruction}
          </h2>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-300 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-600">
          <Keyboard aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          Enter 提交
        </span>
      </div>

      <div className="grid min-h-56 place-items-center rounded-lg border border-stone-200 bg-stone-50 px-5 py-8 text-center">
        <div>
          {prompt.isAudio ? (
            <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-red-100 text-red-800">
              <Volume2 aria-hidden="true" className="size-7" strokeWidth={1.8} />
            </span>
          ) : null}
          <strong className="break-words text-6xl font-semibold leading-none text-stone-950 sm:text-7xl">
            {prompt.display}
          </strong>
          {prompt.supporting ? (
            <span className="mx-auto mt-4 block max-w-md text-pretty text-sm leading-6 text-stone-600">
              {prompt.supporting}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4">
        <label htmlFor={`answer-${task.id}`} className="text-sm font-semibold text-stone-950">
          你的答案
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={`answer-${task.id}`}
            autoFocus
            autoComplete="off"
            disabled={disabled}
            value={answer}
            className="min-h-12 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-4 text-base text-stone-950 outline-none placeholder:text-stone-500 focus:border-red-700 focus:ring-2 focus:ring-red-700/20 disabled:cursor-not-allowed disabled:bg-stone-100"
            placeholder="在这里输入答案"
            onChange={(event) => setAnswer(event.target.value)}
          />
          <button
            type="submit"
            disabled={disabled || answer.trim().length === 0}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-red-700 px-6 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {disabled ? "正在检查..." : "提交答案"}
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </button>
        </div>
        <p className="flex items-start gap-2 text-pretty text-sm text-stone-600">
          <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-700" strokeWidth={1.8} />
          不确定时先写最可能的答案，错题会自动回到后面的练习里。
        </p>
      </div>
    </form>
  );
}

function readPrompt(task: SessionTaskRecord): {
  instruction: string;
  display: string;
  supporting: string | null;
  isAudio: boolean;
} {
  const prompt = task.prompt ?? {};
  const instruction =
    typeof prompt.instruction === "string"
      ? prompt.instruction
      : task.questionType
        ? questionTypeLabels[task.questionType]
        : "回答下面的问题";

  if (typeof prompt.hiragana === "string") {
    return { instruction, display: prompt.hiragana, supporting: null, isAudio: false };
  }
  if (typeof prompt.text === "string") {
    return { instruction, display: prompt.text, supporting: null, isAudio: false };
  }
  if (typeof prompt.audioKey === "string") {
    return {
      instruction,
      display: "听",
      supporting: "听音题会尽量使用浏览器语音播放；如果环境没有日语语音，请按提示手动跟读。",
      isAudio: true,
    };
  }

  return { instruction, display: "?", supporting: "请根据题目要求输入答案。", isAudio: false };
}
