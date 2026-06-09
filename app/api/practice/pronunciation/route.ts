import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import type { PoolConnection } from "mysql2/promise";
import { allKana } from "@/lib/content/kana";
import {
  getLegacyPronunciationProgress,
  upsertLegacyPronunciationProgress,
} from "@/lib/db/repositories/legacy-kana";
import { submitAnswer, type SubmitAnswerInput } from "@/lib/learning/answer-service";
import {
  applyPronunciationSelfRating,
  emptyPronunciationRecord,
} from "@/lib/learning/pronunciation";
import type { PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";

interface PronunciationPayload {
  itemId: string;
  rating: PronunciationStatus;
  responseTimeMs?: number;
}

const localUserId = "local-user";

function isPronunciationStatus(value: unknown): value is PronunciationStatus {
  return value === "steady" || value === "needs_practice";
}

function getIdempotencyKey(request: Request): string {
  return request.headers.get("Idempotency-Key") ?? randomUUID();
}

function getResponseTimeMs(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function isCorrectForRating(rating: PronunciationStatus): boolean {
  return rating === "steady";
}

export async function POST(request: Request) {
  let payload: PronunciationPayload;
  try {
    payload = await request.json() as PronunciationPayload;
  } catch {
    return NextResponse.json({ error: "Pronunciation practice data is required." }, { status: 400 });
  }

  if (!payload.itemId || !isPronunciationStatus(payload.rating)) {
    return NextResponse.json(
      { error: "itemId and a valid self rating are required." },
      { status: 400 },
    );
  }

  if (!allKana.some((item) => item.id === payload.itemId)) {
    return NextResponse.json({ error: "Unknown kana item." }, { status: 400 });
  }

  const occurredAt = new Date().toISOString();
  const today = occurredAt.slice(0, 10);
  let record: PronunciationProgressRecord | undefined;
  const input: SubmitAnswerInput = {
    idempotencyKey: getIdempotencyKey(request),
    userId: localUserId,
    knowledgeItemId: payload.itemId,
    questionTemplateId: null,
    questionType: "speaking_self_rating",
    phase: "free_practice",
    evaluation: {
      source: "legacy_client",
      isCorrect: isCorrectForRating(payload.rating),
      submittedAnswer: payload.rating,
    },
    responseTimeMs: getResponseTimeMs(payload.responseTimeMs),
    usedHint: false,
    uncertain: false,
    questionDifficulty: 1,
    occurredAt,
  };

  await submitAnswer(input, {
    afterPersist: async (connection: PoolConnection) => {
      const row = await getLegacyPronunciationProgress(connection, localUserId, payload.itemId);
      const next = applyPronunciationSelfRating(
        row ?? emptyPronunciationRecord(localUserId, payload.itemId, today),
        payload.rating,
        today,
      );

      await upsertLegacyPronunciationProgress(connection, next);
      record = next;
    },
  });

  return NextResponse.json({
    record:
      record ??
      applyPronunciationSelfRating(
        emptyPronunciationRecord(localUserId, payload.itemId, today),
        payload.rating,
        today,
      ),
  });
}
