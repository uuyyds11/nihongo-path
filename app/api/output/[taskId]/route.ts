import { NextResponse } from "next/server";
import { getOutputWorkspace } from "@/lib/output/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  const { taskId } = await params;
  const workspace = await getOutputWorkspace(taskId);
  return workspace
    ? NextResponse.json(workspace)
    : NextResponse.json({ error: "输出任务不存在。" }, { status: 404 });
}
