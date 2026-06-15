import { NextResponse } from "next/server";
import { getListeningTrack } from "@/lib/listening/catalog";
import { submitListeningShadowing } from "@/lib/listening/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ knowledgeItemId: string }> },
) {
  const { knowledgeItemId } = await params;
  if (!getListeningTrack(knowledgeItemId)) {
    return NextResponse.json({ error: "听力材料不存在。" }, { status: 404 });
  }
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: "Idempotency-Key is required." },
      { status: 400 },
    );
  }

  try {
    const payload = (await request.json()) as {
      status?: unknown;
      responseTimeMs?: unknown;
    };
    return NextResponse.json(
      await submitListeningShadowing({
        knowledgeItemId,
        status: payload.status,
        responseTimeMs: payload.responseTimeMs ?? 0,
        idempotencyKey,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "无法提交跟读自评。",
      },
      { status: 400 },
    );
  }
}

