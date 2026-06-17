import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { AnswerFeedbackRecord } from "@/lib/learning/core-types";

export function AnswerFeedback({ feedback }: { feedback: AnswerFeedbackRecord }) {
  const acceptedAnswer = displayAnswer(feedback.acceptedAnswer);
  const isPronunciationAssessment = feedback.acceptedAnswer === "steady";

  if (feedback.kind === "correct") {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center text-center">
        <span className="grid size-14 place-items-center rounded-full bg-[#edf7f0] text-[#21643a]">
          <CheckCircle2 aria-hidden="true" className="size-8" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-balance text-2xl font-semibold text-[#1d2420]">
          {isPronunciationAssessment ? "已完成跟读" : "回答正确"}
        </h2>
        <p className="mt-2 text-pretty text-[#66716a]">
          {isPronunciationAssessment ? (
            "这次读音已标记为比较稳定。"
          ) : (
            <>
              正确答案：<strong className="font-semibold text-[#1d2420]">{acceptedAnswer}</strong>
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-h-64 content-center gap-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fff4f2] text-[#a33a2c]">
          <XCircle aria-hidden="true" className="size-6" strokeWidth={1.8} />
        </span>
        <div>
          <h2 className="text-balance text-2xl font-semibold text-[#1d2420]">
            {isPronunciationAssessment ? "已加入后续跟读" : "这次还没答对"}
          </h2>
          <p className="mt-2 text-pretty leading-7 text-[#66716a]">
            {isPronunciationAssessment ? (
              "先继续今天的学习，这个场景稍后会再次出现。"
            ) : (
              <>
                正确答案是 <strong className="font-semibold text-[#1d2420]">{acceptedAnswer}</strong>。
                先看清它的写法，再继续下一题。
              </>
            )}
          </p>
        </div>
      </div>
      {feedback.willRetry ? (
        <p className="flex items-start gap-2 rounded-lg bg-[#fff8e8] px-4 py-3 text-pretty text-sm font-medium text-[#715116]">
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
