import { NextResponse } from "next/server";
import { completePlacement } from "@/lib/placement/service";

const localUserId = "local-user";

export async function POST(request: Request) {
  let payload: { attemptId?: unknown };
  try {
    payload = (await request.json()) as { attemptId?: unknown };
  } catch {
    return NextResponse.json({ error: "缺少测评记录。" }, { status: 400 });
  }
  if (typeof payload.attemptId !== "string") {
    return NextResponse.json({ error: "attemptId is required." }, { status: 400 });
  }

  try {
    return NextResponse.json(
      await completePlacement({
        userId: localUserId,
        attemptId: payload.attemptId,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "测评结果生成失败，请重试。",
      },
      { status: 400 },
    );
  }
}
