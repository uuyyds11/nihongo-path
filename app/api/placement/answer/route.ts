import { NextResponse } from "next/server";
import { submitPlacementAnswer } from "@/lib/placement/service";

const localUserId = "local-user";

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: "Idempotency-Key is required." },
      { status: 400 },
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "请提交测评答案。" }, { status: 400 });
  }

  if (
    typeof payload.attemptId !== "string" ||
    typeof payload.questionTemplateId !== "string" ||
    typeof payload.uncertain !== "boolean"
  ) {
    return NextResponse.json(
      { error: "测评记录、题目和确定状态不能为空。" },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(
      await submitPlacementAnswer({
        userId: localUserId,
        attemptId: payload.attemptId,
        questionTemplateId: payload.questionTemplateId,
        submittedAnswer: payload.submittedAnswer,
        uncertain: payload.uncertain,
        responseTimeMs:
          typeof payload.responseTimeMs === "number"
            ? payload.responseTimeMs
            : 0,
        idempotencyKey,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "测评答案提交失败，请重试。",
      },
      { status: 400 },
    );
  }
}
