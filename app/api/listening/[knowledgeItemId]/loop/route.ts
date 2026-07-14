import { NextResponse } from "next/server";
import { getListeningTrack } from "@/lib/listening/catalog";
import { applyListeningLoopAction } from "@/lib/listening/loop-service";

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
      action?: unknown;
      value?: unknown;
    };
    return NextResponse.json(
      await applyListeningLoopAction({
        knowledgeItemId,
        action: payload.action,
        value: payload.value,
        idempotencyKey,
      }),
    );
  } catch (error) {
    const status = errorStatus(error);
    const dueAt = errorDueAt(error);
    return NextResponse.json(
      {
        error: errorMessage(error),
        ...(dueAt ? { dueAt } : {}),
      },
      { status },
    );
  }
}

function errorStatus(error: unknown): number {
  if (typeof error !== "object" || error === null) return 400;
  const status = Number((error as { status?: unknown }).status);
  return Number.isInteger(status) && status >= 400 && status <= 599
    ? status
    : 400;
}

function errorDueAt(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const dueAt = (error as { dueAt?: unknown }).dueAt;
  return typeof dueAt === "string" ? dueAt : null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "听力闭环进度保存失败。";
}
