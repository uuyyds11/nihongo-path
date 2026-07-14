import { NextResponse } from "next/server";
import { getPriorityListeningLoop } from "@/lib/listening/loop-service";

export async function GET() {
  try {
    const priority = await getPriorityListeningLoop();
    return NextResponse.json({ priority: priority ?? null });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "今日听力任务暂时无法加载。",
      },
      { status: 500 },
    );
  }
}
