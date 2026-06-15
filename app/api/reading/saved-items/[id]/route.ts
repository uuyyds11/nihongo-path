import { NextResponse } from "next/server";
import { removeSavedReadingItem } from "@/lib/reading/service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return (await removeSavedReadingItem(id))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "收藏不存在。" }, { status: 404 });
}
