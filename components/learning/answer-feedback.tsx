import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { AnswerFeedbackRecord } from "@/lib/learning/core-types";

export function AnswerFeedback({ feedback }: { feedback: AnswerFeedbackRecord }) {
  const acceptedAnswer = displayAnswer(feedback.acceptedAnswer);
  const isPronunciationAssessment = feedback.acceptedAnswer === "steady";

  if (feedback.kind === "correct") {
    return (
      <div className="grid min-h-64 content-center rounded-[26px] bg-emerald-50/80 p-6 text-center ring-1 ring-emerald-900/10">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-700 text-white shadow-[0_16px_35px_rgba(4,120,87,0.18)]">
          <CheckCircle2 aria-hidden="true" className="size-8" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-balance text-2xl font-semibold text-stone-950">
          {isPronunciationAssessment ? "这次跟读稳定" : "答对了，继续保持"}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-pretty leading-7 text-stone-700">
          {isPronunciationAssessment
            ? "这次读音已经标记为稳定，后面会继续穿插听辨和跟读。"
            : "你的记忆正在变稳，下一题会继续按路线推进。"}
        </p>
        {!isPronunciationAssessment ? (
          <p className="mx-auto mt-4 w-fit rounded-full bg-white px-4 py-2 text-sm text-stone-700 shadow-sm ring-1 ring-black/5">
            正确答案：<strong className="font-semibold text-stone-950">{acceptedAnswer}</strong>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid min-h-64 content-center gap-5 rounded-[26px] bg-amber-50/80 p-6 ring-1 ring-amber-900/10">
      <div className="flex items-start gap-3">
        <XCircle aria-hidden="true" className="mt-0.5 size-8 shrink-0 text-amber-800" strokeWidth={1.8} />
        <div>
          <h2 className="text-balance text-2xl font-semibold text-stone-950">
            {isPronunciationAssessment ? "已加入后续跟读" : "这次还没答对，先看答案"}
          </h2>
          <p className="mt-2 text-pretty leading-7 text-stone-600">
            {isPronunciationAssessment ? (
              "先继续今天的学习，这个读音稍后会再次出现。"
            ) : (
              <>
                标准答案是 <strong className="font-semibold text-stone-950">{acceptedAnswer}</strong>。
                先把读音和写法对上，再继续下一题。
              </>
            )}
          </p>
        </div>
      </div>
      {feedback.willRetry ? (
        <p className="flex items-start gap-2 rounded-2xl bg-white px-4 py-3 text-pretty text-sm font-medium text-amber-950 shadow-sm ring-1 ring-black/5">
          <RotateCcw aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} />
          这个内容已经排入后面的练习，会换一种题型再出现。
        </p>
      ) : null}
    </div>
  );
}

function displayAnswer(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "暂无标准答案";
  }
  return typeof value === "string" ? value : JSON.stringify(value);
}
