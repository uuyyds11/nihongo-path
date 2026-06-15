import { NextResponse } from "next/server";
import { submitAnswer } from "@/lib/learning/answer-service";
import { getPersonalVocabulary } from "@/lib/reading/service";

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey) return NextResponse.json({ error: "Idempotency-Key is required." }, { status: 400 });
  try {
    const payload = await request.json() as { savedItemId?: unknown; submittedAnswer?: unknown };
    if (typeof payload.savedItemId !== "string" || typeof payload.submittedAnswer !== "string") throw new Error("练习内容不完整。");
    const item = (await getPersonalVocabulary()).find((entry) => entry.id === payload.savedItemId);
    if (!item) return NextResponse.json({ error: "收藏不存在。" }, { status: 404 });
    const result = await submitAnswer({
      idempotencyKey, userId: "local-user", knowledgeItemId: item.knowledgeItemId,
      questionTemplateId: `question-${item.knowledgeItemId}-typed-recall`, questionType: "typed_recall", phase: "free_practice",
      evaluation: { source: "server", submittedAnswer: payload.submittedAnswer, acceptedAnswers: [item.surface] },
      responseTimeMs: 0, usedHint: false, uncertain: false,
      questionDifficulty: item.itemType === "word" ? 1 : 1.2, occurredAt: new Date().toISOString(),
    });
    return NextResponse.json({ isCorrect: result.isCorrect, rating: result.rating });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "无法提交练习。" }, { status: 400 });
  }
}
