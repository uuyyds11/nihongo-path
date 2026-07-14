import { describe, expect, it } from "vitest";
import { mapListeningProgressRow } from "@/lib/db/repositories/listening-repository";

describe("listening loop repository mapper", () => {
  it("映射闭环阶段、断点和到期时间", () => {
    const record = mapListeningProgressRow({
      userId: "local-user",
      knowledgeItemId: "listening-test",
      playCount: 2,
      slowPlayCount: 1,
      transcriptRevealCount: 1,
      dictationAttemptCount: 1,
      dictationBestScore: "0.9200",
      shadowingAttemptCount: 1,
      shadowingStatus: "steady",
      completedSessionCount: 1,
      loopStatus: "scheduled",
      loopStage: "day_2",
      loopPhase: "blind_listening",
      currentSentenceIndex: 1,
      difficultyRating: "hard",
      loopCycle: 1,
      loopStageStartedAt: "2026-07-14 08:00:00.000",
      nextLoopReviewAt: "2026-07-16 08:00:00.000",
      loopCompletedAt: null,
      lastPracticedAt: "2026-07-14 08:30:00.000",
      updatedAt: "2026-07-14 08:30:00.000",
    });

    expect(record).toMatchObject({
      loopStatus: "scheduled",
      loopStage: "day_2",
      loopPhase: "blind_listening",
      currentSentenceIndex: 1,
      difficultyRating: "hard",
      loopCycle: 1,
      loopStageStartedAt: "2026-07-14T08:00:00.000Z",
      nextLoopReviewAt: "2026-07-16T08:00:00.000Z",
      loopCompletedAt: null,
    });
  });
});
