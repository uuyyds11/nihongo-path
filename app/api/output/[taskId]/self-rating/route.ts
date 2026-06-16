import { NextResponse } from "next/server";
import { getOutputTask } from "@/lib/output/catalog";
import { submitOutputSelfRating } from "@/lib/output/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  const { taskId } = await params;
  if (!getOutputTask(taskId)) {
    return NextResponse.json({ error: "输出任务不存在。" }, { status: 404 });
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
      rating?: unknown;
      responseTimeMs?: unknown;
    };
    return NextResponse.json(
      await submitOutputSelfRating({
        taskId,
        rating: payload.rating,
        responseTimeMs: payload.responseTimeMs,
        idempotencyKey,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "无法提交输出自评。",
      },
      { status: 400 },
    );
  }
}
