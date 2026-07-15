import { NextResponse } from "next/server";
import { recordListeningLessonAction } from "@/lib/learning/listening-lesson-service";
import { clientError, localUserId, parseAction, readJson, type ListeningRouteContext } from "../_shared";

export async function POST(request: Request, context: ListeningRouteContext) {
  try {
    const { knowledgeItemId } = await context.params;
    const action = parseAction(await readJson(request));
    return NextResponse.json(await recordListeningLessonAction({
      userId: localUserId,
      knowledgeItemId,
      action,
    }));
  } catch (error) {
    return clientError(error);
  }
}
