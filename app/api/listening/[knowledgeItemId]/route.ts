import { NextResponse } from "next/server";
import { getListeningLesson } from "@/lib/learning/listening-lesson-service";
import { clientError, localUserId, type ListeningRouteContext } from "./_shared";

export async function GET(_request: Request, context: ListeningRouteContext) {
  try {
    const { knowledgeItemId } = await context.params;
    return NextResponse.json(await getListeningLesson({ userId: localUserId, knowledgeItemId }));
  } catch (error) {
    return clientError(error);
  }
}
