import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import type { PoolConnection } from "mysql2/promise";
import { allKana } from "@/lib/content/kana";
import {
  getLegacyKanaModeProgress,
  getLegacyMistakeRecord,
  upsertLegacyKanaModeProgress,
  upsertLegacyMistakeRecord,
} from "@/lib/db/repositories/legacy-kana";
import { submitAnswer, type SubmitAnswerInput } from "@/lib/learning/answer-service";
import {
  applyKanaPracticeResult,
  isKanaPracticeDirection,
  isKanaPracticeMode,
} from "@/lib/learning/kana-mode-practice";
import { emptyKanaModeRecord } from "@/lib/learning/kana-srs";
import type {
  KanaModeProgressRecord,
  KanaPracticeDirection,
  KanaPracticeMode,
  MistakeRecord,
} from "@/lib/learning/types";

interface KanaModePayload {
  itemId: string;
  mode: KanaPracticeMode;
  direction: KanaPracticeDirection;
  isCorrect: boolean;
  submittedAnswer?: unknown;
  responseTimeMs?: number;
}

const localUserId = "local-user";

function getIdempotencyKey(request: Request): string {
  return request.headers.get("Idempotency-Key") ?? randomUUID();
}

function getResponseTimeMs(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function questionTypeForMode(mode: KanaPracticeMode): SubmitAnswerInput["questionType"] {
  if (mode === "listening") {
    return "audio_choice";
  }

  if (mode === "kana_pair") {
    return "kana_pair";
  }

  return "typed_recall";
}

function legacyEvaluation(payload: KanaModePayload): SubmitAnswerInput["evaluation"] {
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
  let payload: KanaModePayload;
  try {
    payload = await request.json() as KanaModePayload;
  } catch {
    return NextResponse.json({ error: "Kana practice data is required." }, { status: 400 });
  }

  if (
    !payload.itemId ||
    !isKanaPracticeMode(payload.mode) ||
    !isKanaPracticeDirection(payload.direction) ||
    typeof payload.isCorrect !== "boolean"
  ) {
    return NextResponse.json(
      { error: "itemId, mode, direction, and isCorrect are required." },
      { status: 400 },
    );
  }

  if (!allKana.some((item) => item.id === payload.itemId)) {
    return NextResponse.json({ error: "Unknown kana item." }, { status: 400 });
  }

  const occurredAt = new Date().toISOString();
  const today = occurredAt.slice(0, 10);
  let progress: KanaModeProgressRecord | undefined;
  let mistake: MistakeRecord | undefined;
  const input: SubmitAnswerInput = {
    idempotencyKey: getIdempotencyKey(request),
    userId: localUserId,
    knowledgeItemId: payload.itemId,
    questionTemplateId: null,
    questionType: questionTypeForMode(payload.mode),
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
      const [progressRow, mistakeRow] = await Promise.all([
        getLegacyKanaModeProgress(connection, localUserId, payload.itemId, payload.mode),
        getLegacyMistakeRecord(connection, localUserId, payload.itemId, payload.mode, payload.direction),
      ]);
      const result = applyKanaPracticeResult({
        progress: progressRow ?? emptyKanaModeRecord(localUserId, payload.itemId, payload.mode),
        mistake: mistakeRow,
        isCorrect: payload.isCorrect,
        direction: payload.direction,
        today,
      });

      await upsertLegacyKanaModeProgress(connection, result.progress);
      await upsertLegacyMistakeRecord(connection, result.mistake);
      progress = result.progress;
      mistake = result.mistake;
    },
  });

  const fallback = applyKanaPracticeResult({
    progress: emptyKanaModeRecord(localUserId, payload.itemId, payload.mode),
    mistake: undefined,
    isCorrect: payload.isCorrect,
    direction: payload.direction,
    today,
  });

  return NextResponse.json({
    progress: progress ?? fallback.progress,
    mistake: mistake ?? fallback.mistake,
  });
}
