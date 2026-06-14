"use client";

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
      <div>
        <p className="text-sm font-semibold text-stone-600">
          {task.questionType ? questionTypeLabels[task.questionType] : "回答问题"}
        </p>
        <h2 className="mt-3 text-balance text-2xl font-semibold leading-snug text-stone-950 sm:text-3xl">
          {prompt.instruction}
        </h2>
      </div>

      <div className="grid min-h-44 place-items-center rounded-lg bg-white px-5 py-8 text-center shadow-sm">
        <strong className="break-words text-6xl font-semibold leading-none text-stone-950 sm:text-7xl">
          {prompt.display}
        </strong>
        {prompt.supporting ? (
          <span className="mt-3 block text-pretty text-sm text-stone-600">{prompt.supporting}</span>
        ) : null}
      </div>

      <div className="grid gap-2">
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
            className="min-h-12 rounded-lg bg-red-700 px-6 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {disabled ? "正在检查..." : "提交答案"}
          </button>
        </div>
        <p className="text-pretty text-sm text-stone-600">按 Enter 也可以提交。</p>
      </div>
    </form>
  );
}

function readPrompt(task: SessionTaskRecord): {
  instruction: string;
  display: string;
  supporting: string | null;
} {
  const prompt = task.prompt ?? {};
  const instruction =
    typeof prompt.instruction === "string"
      ? prompt.instruction
      : task.questionType
        ? questionTypeLabels[task.questionType]
        : "回答下面的问题";

  if (typeof prompt.hiragana === "string") {
    return { instruction, display: prompt.hiragana, supporting: null };
  }
  if (typeof prompt.text === "string") {
    return { instruction, display: prompt.text, supporting: null };
  }
  if (typeof prompt.audioKey === "string") {
    return {
      instruction,
      display: "听",
      supporting: "当前阶段请直接输入你认为对应的假名。",
    };
  }

  return { instruction, display: "?", supporting: "请根据题目要求输入答案。" };
}
