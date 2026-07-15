import { NextResponse } from "next/server";
import { completeListeningStage } from "@/lib/learning/listening-lesson-service";
import { clientError, isStage, localUserId, readJson, type ListeningRouteContext } from "../_shared";

export async function POST(request: Request, context: ListeningRouteContext) {
  try {
    const { knowledgeItemId } = await context.params;
    const payload = await readJson(request);
    if (!isStage(payload.expectedStage) || payload.expectedStage === "completed") {
      throw new Error("A valid current stage is required.");
    }
    return NextResponse.json(await completeListeningStage({
      userId: localUserId,
      knowledgeItemId,
      expectedStage: payload.expectedStage,
    }));
  } catch (error) {
    return clientError(error);
  }
}
