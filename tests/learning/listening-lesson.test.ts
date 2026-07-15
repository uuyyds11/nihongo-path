import { describe, expect, it } from "vitest";
import {
  applyListeningLessonAction,
  completeListeningLessonStage,
  createListeningLessonProgress,
  decodeListeningLessonStageState,
  type ListeningLessonProgress,
} from "@/lib/learning/listening-lesson";

const now = "2026-07-14T08:00:00.000Z";

function createProgress() {
  return createListeningLessonProgress({
    userId: "user-1",
    knowledgeItemId: "speaking-self-introduction",
    now,
  });
}

describe("listening lesson", () => {
  it("starts a supported lesson in blind listening", () => {
    const progress = createProgress();

    expect(progress).toMatchObject({
      userId: "user-1",
      knowledgeItemId: "speaking-self-introduction",
      currentStage: "blind_listen",
      currentPhraseIndex: 0,
      stageState: {},
      completedAt: null,
    });
  });

  it("rejects unsupported lessons", () => {
    expect(() =>
      createListeningLessonProgress({
        userId: "user-1",
        knowledgeItemId: "speaking-daily-sequence-n4",
        now,
      }),
    ).toThrow("Unsupported listening lesson");
  });

  it("records only valid actions for the current stage", () => {
    const completedAudio = applyListeningLessonAction(createProgress(), {
      type: "audio_completed",
      stage: "blind_listen",
      audioId: "speaking-self-introduction-normal",
    }, now);

    expect(completedAudio.stageState.blindAudioCompleted).toBe(true);
    expect(() =>
      applyListeningLessonAction(createProgress(), {
        type: "phrase_shadowed",
        stage: "shadowing",
        phraseId: "hajimemashite",
      }, now),
    ).toThrow("Stale listening lesson action");
    expect(() =>
      applyListeningLessonAction(createProgress(), {
        type: "audio_completed",
        stage: "blind_listen",
        audioId: "unknown-audio",
      }, now),
    ).toThrow("Invalid listening lesson audio");
  });

  it("requires blind audio evidence and advances exactly one stage", () => {
    expect(() => completeListeningLessonStage(createProgress(), "blind_listen", now)).toThrow(
      "Listening stage is incomplete",
    );

    const ready = applyListeningLessonAction(createProgress(), {
      type: "audio_completed",
      stage: "blind_listen",
      audioId: "speaking-self-introduction-normal",
    }, now);
    const advanced = completeListeningLessonStage(ready, "blind_listen", now);

    expect(advanced.currentStage).toBe("intensive_listen");
  });

  it("requires every phrase in intensive listening", () => {
    let progress = completeListeningLessonStage(
      applyListeningLessonAction(createProgress(), {
        type: "audio_completed",
        stage: "blind_listen",
        audioId: "speaking-self-introduction-normal",
      }, now),
      "blind_listen",
      now,
    );

    for (const phraseId of ["hajimemashite", "watashi-wa-rin-desu"]) {
      progress = applyListeningLessonAction(progress, {
        type: "audio_completed",
        stage: "intensive_listen",
        audioId: phraseId,
      }, now);
    }
    expect(() => completeListeningLessonStage(progress, "intensive_listen", now)).toThrow(
      "Listening stage is incomplete",
    );

    progress = applyListeningLessonAction(progress, {
      type: "audio_completed",
      stage: "intensive_listen",
      audioId: "yoroshiku-onegaishimasu",
    }, now);
    expect(completeListeningLessonStage(progress, "intensive_listen", now).currentStage).toBe(
      "shadowing",
    );
  });

  it("persists phrase selection and requires every phrase to be shadowed", () => {
    let progress: ListeningLessonProgress = { ...createProgress(), currentStage: "shadowing" };
    progress = applyListeningLessonAction(progress, {
      type: "phrase_selected",
      stage: "shadowing",
      phraseId: "watashi-wa-rin-desu",
    }, now);
    expect(progress.currentPhraseIndex).toBe(1);

    for (const phraseId of [
      "hajimemashite",
      "watashi-wa-rin-desu",
      "yoroshiku-onegaishimasu",
    ]) {
      progress = applyListeningLessonAction(progress, {
        type: "phrase_shadowed",
        stage: "shadowing",
        phraseId,
      }, now);
    }
    expect(completeListeningLessonStage(progress, "shadowing", now).currentStage).toBe("retell");
  });

  it("requires explicit retelling completion", () => {
    let progress: ListeningLessonProgress = { ...createProgress(), currentStage: "retell" };
    progress = applyListeningLessonAction(progress, {
      type: "original_revealed",
      stage: "retell",
    }, now);
    expect(() => completeListeningLessonStage(progress, "retell", now)).toThrow(
      "Listening stage is incomplete",
    );

    progress = applyListeningLessonAction(progress, {
      type: "retelling_completed",
      stage: "retell",
    }, now);
    const completed = completeListeningLessonStage(progress, "retell", now);
    expect(completed.currentStage).toBe("completed");
    expect(completed.completedAt).toBe(now);
  });

  it("does not move completed or stale progress backward", () => {
    const completed = {
      ...createProgress(),
      currentStage: "completed" as const,
      completedAt: now,
    };

    expect(completeListeningLessonStage(completed, "retell", now)).toEqual(completed);
    expect(() => completeListeningLessonStage(createProgress(), "intensive_listen", now)).toThrow(
      "Stale listening lesson stage",
    );
  });

  it("allows audio bypass only after the caller reports a playback error", () => {
    expect(() =>
      applyListeningLessonAction(createProgress(), {
        type: "audio_bypassed",
        stage: "blind_listen",
        audioId: "speaking-self-introduction-normal",
        playbackError: false,
      }, now),
    ).toThrow("Playback error evidence is required");

    const progress = applyListeningLessonAction(createProgress(), {
      type: "audio_bypassed",
      stage: "blind_listen",
      audioId: "speaking-self-introduction-normal",
      playbackError: true,
    }, now);
    expect(completeListeningLessonStage(progress, "blind_listen", now).currentStage).toBe(
      "intensive_listen",
    );
  });

  it("treats malformed persisted JSON as empty evidence", () => {
    expect(decodeListeningLessonStageState("not json")).toEqual({});
    expect(decodeListeningLessonStageState({ intensivePhraseIds: "all" })).toEqual({});
  });
});
