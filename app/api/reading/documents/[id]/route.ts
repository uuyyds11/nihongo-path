import { NextResponse } from "next/server";
import { getReadingWorkspace, removeReadingDocument } from "@/lib/reading/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const workspace = await getReadingWorkspace(id);
  return workspace
    ? NextResponse.json(workspace)
    : NextResponse.json({ error: "阅读材料不存在。" }, { status: 404 });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return (await removeReadingDocument(id))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "阅读材料不存在。" }, { status: 404 });
}
