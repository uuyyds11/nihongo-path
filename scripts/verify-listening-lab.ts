import { stat } from "node:fs/promises";
import path from "node:path";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/pool";
import { listeningCatalog } from "@/lib/listening/catalog";
import { applyListeningLoopAction } from "@/lib/listening/loop-service";
import { completeLoopStage } from "@/lib/listening/loop-schedule";
import type { ListeningLoopStage } from "@/lib/listening/types";
import {
  submitListeningDictation,
  submitListeningShadowing,
  trackListeningEvent,
} from "@/lib/listening/service";
import { loadLocalEnv } from "./load-local-env";

const userId = "verify-listening-user";

loadLocalEnv();

async function main() {
  const pool = await getDb();
  const track = listeningCatalog[0];
  if (!track) throw new Error("Listening catalog is empty.");

  try {
    await reset(pool);
    await verifyTables(pool);
    await verifyAssets();
    const verifiedStageCount = verifyEightStageSchedule();

    const firstEvent = await trackListeningEvent({
      userId,
      knowledgeItemId: track.knowledgeItemId,
      eventType: "play",
      idempotencyKey: "verify-listening-play",
    });
    const duplicateEvent = await trackListeningEvent({
      userId,
      knowledgeItemId: track.knowledgeItemId,
      eventType: "play",
      idempotencyKey: "verify-listening-play",
    });
    if (firstEvent.duplicate || !duplicateEvent.duplicate) {
      throw new Error("Listening event idempotency failed.");
    }

    const dictation = await submitListeningDictation({
      userId,
      knowledgeItemId: track.knowledgeItemId,
      submitted: track.transcript,
      responseTimeMs: 2_000,
      idempotencyKey: "verify-listening-dictation",
    });
    if (dictation.dictation.score !== 1 || !dictation.answer.isCorrect) {
      throw new Error("Exact dictation did not produce correct FSRS evidence.");
    }

    await submitListeningShadowing({
      userId,
      knowledgeItemId: track.knowledgeItemId,
      status: "steady",
      responseTimeMs: 8_000,
      idempotencyKey: "verify-listening-shadowing",
    });

    await verifyInitialLoopStage(track.knowledgeItemId);

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT playCount, dictationAttemptCount, dictationBestScore,
              shadowingAttemptCount, shadowingStatus
       FROM listening_progress
       WHERE userId = ? AND knowledgeItemId = ?`,
      [userId, track.knowledgeItemId],
    );
    const progress = rows[0];
    if (
      !progress ||
      Number(progress.playCount) !== 1 ||
      Number(progress.dictationAttemptCount) !== 1 ||
      Number(progress.dictationBestScore) !== 1 ||
      Number(progress.shadowingAttemptCount) !== 1 ||
      String(progress.shadowingStatus) !== "steady"
    ) {
      throw new Error("Listening progress verification failed.");
    }

    const [answerRows] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS count
       FROM answer_events
       WHERE userId = ? AND knowledgeItemId = ?`,
      [userId, track.knowledgeItemId],
    );
    if (Number(answerRows[0]?.count) !== 2) {
      throw new Error("Expected dictation and shadowing answer evidence.");
    }

    const [loopRows] = await pool.execute<RowDataPacket[]>(
      `SELECT loopStatus, loopStage, nextLoopReviewAt
       FROM listening_progress
       WHERE userId = ? AND knowledgeItemId = ?`,
      [userId, track.knowledgeItemId],
    );
    const loopProgress = loopRows[0];
    if (
      !loopProgress ||
      String(loopProgress.loopStatus) !== "scheduled" ||
      String(loopProgress.loopStage) !== "same_day" ||
      !loopProgress.nextLoopReviewAt
    ) {
      throw new Error("Initial listening loop stage did not schedule same-day review.");
    }

    const [completionRows] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS count
       FROM listening_loop_stage_completions
       WHERE userId = ? AND knowledgeItemId = ? AND loopStage = 'initial'`,
      [userId, track.knowledgeItemId],
    );
    if (Number(completionRows[0]?.count) !== 1) {
      throw new Error("Expected exactly one initial-stage completion record.");
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          migration: "20260714_listening_loop",
          verifiedStageCount,
          trackCount: listeningCatalog.length,
          verifiedTrack: track.knowledgeItemId,
          playCount: Number(progress.playCount),
          dictationBestScore: Number(progress.dictationBestScore),
          shadowingStatus: String(progress.shadowingStatus),
          answerEvidenceCount: Number(answerRows[0]?.count),
          nextLoopStage: String(loopProgress.loopStage),
        },
        null,
        2,
      ),
    );
  } finally {
    await reset(pool);
    await pool.end();
  }
}

async function verifyTables(pool: Pool) {
  const [rows] = await pool.query<(RowDataPacket & { tableName: string })[]>(
    `SELECT TABLE_NAME AS tableName
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN (
         'listening_progress',
         'listening_event_keys',
         'listening_loop_stage_completions',
         'listening_loop_event_keys'
       )`,
  );
  const tables = new Set(rows.map((row) => String(row.tableName)));
  if (
    !tables.has("listening_progress") ||
    !tables.has("listening_event_keys") ||
    !tables.has("listening_loop_stage_completions") ||
    !tables.has("listening_loop_event_keys")
  ) {
    throw new Error("Listening lab tables are missing.");
  }
}

function verifyEightStageSchedule() {
  const expectedStages: ListeningLoopStage[] = [
    "initial",
    "same_day",
    "day_1",
    "day_2",
    "day_4",
    "day_7",
    "day_14",
    "day_28",
  ];
  let completedAt = new Date("2026-07-14T00:00:00.000Z");

  // 逐阶把“到期时间”作为下一阶的实际完成时间，验证完整链路不会跳阶或循环。
  for (let index = 0; index < expectedStages.length; index += 1) {
    const stage = expectedStages[index];
    const result = completeLoopStage(stage, completedAt);
    const expectedNext = expectedStages[index + 1] ?? null;
    if (result.nextStage !== expectedNext) {
      throw new Error(`Listening loop schedule broke after ${stage}.`);
    }
    if (expectedNext && !result.nextReviewAt) {
      throw new Error(`Listening loop schedule omitted due time after ${stage}.`);
    }
    if (result.nextReviewAt) completedAt = new Date(result.nextReviewAt);
  }

  return expectedStages.length;
}

async function verifyInitialLoopStage(knowledgeItemId: string) {
  const actions = [
    { action: "start_stage", value: null },
    { action: "set_difficulty", value: "suitable" },
    { action: "advance_phase", value: null },
    { action: "set_sentence", value: 0 },
    { action: "advance_phase", value: null },
    { action: "advance_phase", value: null },
    { action: "advance_phase", value: null },
  ] as const;

  for (const [index, input] of actions.entries()) {
    const result = await applyListeningLoopAction({
      userId,
      knowledgeItemId,
      action: input.action,
      value: input.value,
      idempotencyKey: `verify-listening-loop-${index}`,
    });
    if (result.duplicate) {
      throw new Error(`Listening loop action ${index} was unexpectedly duplicated.`);
    }
  }
}

async function verifyAssets() {
  for (const track of listeningCatalog) {
    const filePath = path.join(
      process.cwd(),
      "public",
      track.audioPath.replace(/^\//, ""),
    );
    if ((await stat(filePath)).size < 1_000) {
      throw new Error(`Listening audio is missing: ${track.knowledgeItemId}`);
    }
  }
}

async function reset(pool: Pool) {
  await pool.execute("DELETE FROM listening_loop_event_keys WHERE userId = ?", [
    userId,
  ]);
  await pool.execute(
    "DELETE FROM listening_loop_stage_completions WHERE userId = ?",
    [userId],
  );
  await pool.execute("DELETE FROM listening_event_keys WHERE userId = ?", [
    userId,
  ]);
  await pool.execute("DELETE FROM listening_progress WHERE userId = ?", [
    userId,
  ]);
  await pool.execute("DELETE FROM answer_events WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM memory_states WHERE userId = ?", [userId]);
  await pool.execute("DELETE FROM mastery_states WHERE userId = ?", [userId]);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
