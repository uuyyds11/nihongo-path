import { NextResponse } from "next/server";
import { getOrCreatePlacement } from "@/lib/placement/service";

const localUserId = "local-user";

export async function GET() {
  try {
    return NextResponse.json(
      await getOrCreatePlacement({ userId: localUserId }),
    );
  } catch {
    return NextResponse.json(
      { error: "暂时无法创建或恢复水平测评，请重试。" },
      { status: 500 },
    );
  }
}
