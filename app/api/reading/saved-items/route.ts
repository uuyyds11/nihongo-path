import { NextResponse } from "next/server";
import { saveReadingItem } from "@/lib/reading/service";

export async function POST(request: Request) {
  try {
    const item = await saveReadingItem(await request.json());
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "无法收藏内容。" },
      { status: 400 },
    );
  }
}
