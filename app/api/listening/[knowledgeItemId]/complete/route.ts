import { NextResponse } from "next/server";
import { completeListeningLesson } from "@/lib/learning/listening-lesson-service";
import { clientError, localUserId, readJson, type ListeningRouteContext } from "../_shared";

export async function POST(request: Request, context: ListeningRouteContext) {
  try {
    const { knowledgeItemId } = await context.params;
    const payload = await readJson(request);
    if (payload.assessment !== "steady" && payload.assessment !== "needs_practice") {
      throw new Error("A valid listening assessment is required.");
    }
    return NextResponse.json(await completeListeningLesson({
      userId: localUserId,
      knowledgeItemId,
      assessment: payload.assessment,
    }));
  } catch (error) {
    return clientError(error);
  }
}
