import { NextResponse } from "next/server";
import { isDailyGoalMinutes } from "@/lib/learning/daily-goal";
import { updateDailyGoal } from "@/lib/learning/session-service";

const localUserId = "local-user";

export async function POST(request: Request) {
  let payload: { targetMinutes?: unknown };

  try {
    payload = (await request.json()) as { targetMinutes?: unknown };
  } catch {
    return NextResponse.json({ error: "Daily goal data is required." }, { status: 400 });
  }

  if (!isDailyGoalMinutes(payload.targetMinutes)) {
    return NextResponse.json(
      { error: "targetMinutes must be 10, 15, or 20." },
      { status: 400 },
    );
  }

  try {
    const goal = await updateDailyGoal({
      userId: localUserId,
      targetMinutes: payload.targetMinutes,
    });
    return NextResponse.json(goal);
  } catch {
    return NextResponse.json({ error: "Unable to update daily goal." }, { status: 500 });
  }
}
