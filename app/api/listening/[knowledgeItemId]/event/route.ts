import { NextResponse } from "next/server";
import { getListeningTrack } from "@/lib/listening/catalog";
import { trackListeningEvent } from "@/lib/listening/service";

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
    const payload = (await request.json()) as { eventType?: unknown };
    return NextResponse.json(
      await trackListeningEvent({
        knowledgeItemId,
        eventType: payload.eventType,
        idempotencyKey,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "无法记录听力训练事件。",
      },
      { status: 400 },
    );
  }
}

