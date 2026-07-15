import { describe, expect, it } from "vitest";
import { mapListeningLessonProgressRow } from "@/lib/db/repositories/listening-lesson-repository";

describe("listening lesson repository", () => {
  it("maps persisted phrase and stage evidence", () => {
    const progress = mapListeningLessonProgressRow({
      userId: "user-1",
      knowledgeItemId: "speaking-time-answer",
      currentStage: "shadowing",
      currentPhraseIndex: 1,
      stageStateJson: JSON.stringify({ shadowedPhraseIds: ["ima-nanji-desu-ka"] }),
      startedAt: "2026-07-14 08:00:00.000",
      updatedAt: "2026-07-14 08:05:00.000",
      completedAt: null,
    });

    expect(progress).toMatchObject({
      currentStage: "shadowing",
      currentPhraseIndex: 1,
      stageState: { shadowedPhraseIds: ["ima-nanji-desu-ka"] },
      startedAt: "2026-07-14T08:00:00.000Z",
    });
  });

  it("does not unlock a stage from malformed JSON", () => {
    const progress = mapListeningLessonProgressRow({
      userId: "user-1",
      knowledgeItemId: "speaking-time-answer",
      currentStage: "intensive_listen",
      currentPhraseIndex: 0,
      stageStateJson: "not-json",
      startedAt: new Date("2026-07-14T08:00:00.000Z"),
      updatedAt: new Date("2026-07-14T08:00:00.000Z"),
      completedAt: null,
    });

    expect(progress.stageState).toEqual({});
  });
});
