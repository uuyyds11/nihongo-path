import { NextResponse } from "next/server";
import { completeSession } from "@/lib/learning/session-service";

const localUserId = "local-user";

export async function POST(request: Request) {
  let payload: { sessionId?: unknown };

  try {
    payload = (await request.json()) as { sessionId?: unknown };
  } catch {
    return NextResponse.json({ error: "Session data is required." }, { status: 400 });
  }

  if (typeof payload.sessionId !== "string") {
    return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  }

  try {
    const result = await completeSession({
      userId: localUserId,
      sessionId: payload.sessionId,
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to complete session." },
      { status: 400 },
    );
  }
}
