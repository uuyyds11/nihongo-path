import { NextResponse } from "next/server";
import { getListeningWorkspace } from "@/lib/listening/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ knowledgeItemId: string }> },
) {
  const { knowledgeItemId } = await params;
  const workspace = await getListeningWorkspace(knowledgeItemId);
  return workspace
    ? NextResponse.json(workspace)
    : NextResponse.json({ error: "听力材料不存在。" }, { status: 404 });
}

