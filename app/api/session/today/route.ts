import { NextResponse } from "next/server";
import { getOrCreateTodaySession } from "@/lib/learning/session-service";

const localUserId = "local-user";

export async function GET() {
  try {
    const result = await getOrCreateTodaySession({ userId: localUserId });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to create or resume today's session." },
      { status: 500 },
    );
  }
}
