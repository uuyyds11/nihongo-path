import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListeningLibrary } from "@/components/listening/listening-library";
import type { ListeningTrackSummary } from "@/lib/listening/types";

function track(
  id: string,
  level: ListeningTrackSummary["level"],
  title: string,
): ListeningTrackSummary {
  return {
    knowledgeItemId: id,
    topicId: `topic-${level}`,
    topicCode: `topic-${level}`,
    topicTitle: `${level.toUpperCase()} 主题`,
    level,
    title,
    transcript: "日本語を勉強します。",
    summary: "学习日语。",
    focus: "听清主要动作。",
    sentences: ["日本語を勉強します。"],
    difficulty: 1,
    audioPath: `/audio/listening/${id}.mp3`,
    progress: {
      userId: "local-user",
      knowledgeItemId: id,
      playCount: 0,
      slowPlayCount: 0,
      transcriptRevealCount: 0,
      dictationAttemptCount: 0,
      dictationBestScore: 0,
      shadowingAttemptCount: 0,
      shadowingStatus: "unseen",
      completedSessionCount: 0,
      loopStatus: "not_started",
      loopStage: "initial",
      loopPhase: "blind_listening",
      currentSentenceIndex: 0,
      difficultyRating: null,
      loopCycle: 1,
      loopStageStartedAt: null,
      nextLoopReviewAt: null,
      loopCompletedAt: null,
      lastPracticedAt: null,
      updatedAt: "1970-01-01T00:00:00.000Z",
    },
  };
}

describe("ListeningLibrary", () => {
  it("filters course listening tracks by JLPT level", () => {
    render(
      <ListeningLibrary
        tracks={[
          track("listening-n5", "n5", "N5 自我介绍"),
          track("listening-n4", "n4", "N4 周末计划"),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "N4" }));
    expect(screen.getByRole("link", { name: /N4 周末计划/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /N5 自我介绍/ })).toBeNull();
  });
});
