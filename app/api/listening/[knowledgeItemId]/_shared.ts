import { NextResponse } from "next/server";
import { listeningLessonStages, type ListeningLessonAction } from "@/lib/learning/listening-lesson";

export const localUserId = "local-user";

export type ListeningRouteContext = {
  params: Promise<{ knowledgeItemId: string }>;
};

export function clientError(error: unknown) {
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "Unable to update listening lesson." },
    { status: 400 },
  );
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const value = await request.json();
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Request data is required.");
  }
  return value as Record<string, unknown>;
}

export function isStage(value: unknown): value is ListeningLessonAction["stage"] {
  return typeof value === "string" && listeningLessonStages.includes(value as never);
}

export function parseAction(value: Record<string, unknown>): ListeningLessonAction {
  if (!isStage(value.stage) || typeof value.type !== "string") {
    throw new Error("A valid listening action and stage are required.");
  }
  if (value.type === "audio_completed" && typeof value.audioId === "string") {
    return { type: value.type, stage: value.stage, audioId: value.audioId };
  }
  if (
    value.type === "audio_bypassed" &&
    typeof value.audioId === "string" &&
    typeof value.playbackError === "boolean"
  ) {
    return {
      type: value.type,
      stage: value.stage,
      audioId: value.audioId,
      playbackError: value.playbackError,
    };
  }
  if (
    (value.type === "phrase_selected" || value.type === "phrase_shadowed") &&
    typeof value.phraseId === "string"
  ) {
    return { type: value.type, stage: value.stage, phraseId: value.phraseId };
  }
  if (value.type === "original_revealed" || value.type === "retelling_completed") {
    return { type: value.type, stage: value.stage };
  }
  throw new Error("A valid listening action is required.");
}
