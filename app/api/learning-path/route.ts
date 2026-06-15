import { NextResponse } from "next/server";
import {
  getLearningPath,
  saveManualLearningPath,
} from "@/lib/placement/service";
import { isLearningLevel } from "@/lib/placement/types";

const localUserId = "local-user";

export async function GET() {
  try {
    return NextResponse.json(await getLearningPath({ userId: localUserId }));
  } catch {
    return NextResponse.json(
      { error: "学习路线暂时无法加载。" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let payload: { level?: unknown };
  try {
    payload = (await request.json()) as { level?: unknown };
  } catch {
    return NextResponse.json({ error: "请选择学习等级。" }, { status: 400 });
  }
  if (!isLearningLevel(payload.level)) {
    return NextResponse.json(
      { error: "level must be kana, n5, n4, n3, n2, or n1." },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(
      await saveManualLearningPath({
        userId: localUserId,
        level: payload.level,
      }),
    );
  } catch {
    return NextResponse.json(
      { error: "学习路线保存失败，请重试。" },
      { status: 500 },
    );
  }
}
