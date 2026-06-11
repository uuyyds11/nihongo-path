import { NextResponse } from "next/server";
import { submitSessionAnswer } from "@/lib/learning/session-service";

const localUserId = "local-user";

interface AnswerPayload {
  sessionId?: unknown;
  taskId?: unknown;
  submittedAnswer?: unknown;
  responseTimeMs?: unknown;
}

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key");

  if (!idempotencyKey) {
    return NextResponse.json({ error: "Idempotency-Key is required." }, { status: 400 });
  }

  let payload: AnswerPayload;

  try {
    payload = (await request.json()) as AnswerPayload;
  } catch {
    return NextResponse.json({ error: "Answer data is required." }, { status: 400 });
  }

  if (typeof payload.sessionId !== "string" || typeof payload.taskId !== "string") {
    return NextResponse.json(
      { error: "sessionId and taskId are required." },
      { status: 400 },
    );
  }

  try {
    const result = await submitSessionAnswer({
      userId: localUserId,
      sessionId: payload.sessionId,
      taskId: payload.taskId,
      idempotencyKey,
      submittedAnswer: payload.submittedAnswer,
      responseTimeMs:
        typeof payload.responseTimeMs === "number" ? payload.responseTimeMs : 0,
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to submit answer." },
      { status: 400 },
    );
  }
}
