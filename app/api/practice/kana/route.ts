import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import type { PoolConnection } from "mysql2/promise";
import {
  getLegacyProgressRecord,
  upsertLegacyProgressRecord,
} from "@/lib/db/repositories/legacy-kana";
import { submitAnswer, type SubmitAnswerInput } from "@/lib/learning/answer-service";
import { applyAnswerResult } from "@/lib/learning/review";
import type { ProgressRecord } from "@/lib/learning/types";

interface PracticePayload {
  itemId: string;
  isCorrect: boolean;
  submittedAnswer?: unknown;
  responseTimeMs?: number;
}

const localUserId = "local-user";

function emptyRecord(itemId: string): ProgressRecord {
  return {
    userId: localUserId,
    itemType: "kana",
    itemId,
    status: "new",
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

function getIdempotencyKey(request: Request): string {
  return request.headers.get("Idempotency-Key") ?? randomUUID();
}

function getResponseTimeMs(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function legacyEvaluation(payload: PracticePayload): SubmitAnswerInput["evaluation"] {
  if ("submittedAnswer" in payload) {
    return {
      source: "legacy_client",
      isCorrect: payload.isCorrect,
      submittedAnswer: payload.submittedAnswer,
    };
  }

  return {
    source: "legacy_client",
    isCorrect: payload.isCorrect,
  };
}

export async function POST(request: Request) {
  let payload: PracticePayload;
  try {
    payload = await request.json() as PracticePayload;
  } catch {
    return NextResponse.json({ error: "Practice data is required." }, { status: 400 });
  }

  if (!payload.itemId || typeof payload.isCorrect !== "boolean") {
    return NextResponse.json({ error: "itemId and isCorrect are required." }, { status: 400 });
  }

  const occurredAt = new Date().toISOString();
  const today = occurredAt.slice(0, 10);
  let record: ProgressRecord | undefined;
  const input: SubmitAnswerInput = {
    idempotencyKey: getIdempotencyKey(request),
    userId: localUserId,
    knowledgeItemId: payload.itemId,
    questionTemplateId: null,
    questionType: "typed_recall",
    phase: "free_practice",
    evaluation: legacyEvaluation(payload),
    responseTimeMs: getResponseTimeMs(payload.responseTimeMs),
    usedHint: false,
    uncertain: false,
    questionDifficulty: 1,
    occurredAt,
  };

  await submitAnswer(input, {
    afterPersist: async (connection: PoolConnection) => {
      const row = await getLegacyProgressRecord(connection, localUserId, "kana", payload.itemId);
      const next = applyAnswerResult(row ?? emptyRecord(payload.itemId), payload.isCorrect, today);

      await upsertLegacyProgressRecord(connection, next);
      record = next;
    },
  });

  return NextResponse.json({
    record: record ?? applyAnswerResult(emptyRecord(payload.itemId), payload.isCorrect, today),
  });
}
