import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriorityListeningCard } from "@/components/listening/priority-listening-card";
import type { ListeningPriorityData } from "@/lib/listening/types";

const priority: ListeningPriorityData = {
  track: {
    knowledgeItemId: "listening-test",
    topicId: "topic-test",
    topicCode: "test",
    topicTitle: "日常生活",
    level: "n5",
    title: "早晨的行动",
    transcript: "六時に起きます。",
    summary: "六点起床。",
    focus: "听清时间。",
    sentences: ["六時に起きます。"],
    difficulty: 1,
    audioPath: "/audio/listening/listening-test.mp3",
  },
  progress: {
    userId: "local-user",
    knowledgeItemId: "listening-test",
    playCount: 1,
    slowPlayCount: 0,
    transcriptRevealCount: 0,
    dictationAttemptCount: 0,
    dictationBestScore: 0,
    shadowingAttemptCount: 0,
    shadowingStatus: "unseen",
    completedSessionCount: 4,
    loopStatus: "in_progress",
    loopStage: "day_4",
    loopPhase: "shadowing",
    currentSentenceIndex: 0,
    difficultyRating: "suitable",
    loopCycle: 1,
    loopStageStartedAt: "2026-07-14T08:00:00.000Z",
    nextLoopReviewAt: null,
    loopCompletedAt: null,
    lastPracticedAt: "2026-07-14T08:05:00.000Z",
    updatedAt: "2026-07-14T08:05:00.000Z",
  },
  loop: {
    status: "in_progress",
    stage: "day_4",
    phase: "shadowing",
    stageNumber: 5,
    stageCount: 8,
    isDue: false,
    dueAt: null,
  },
};

describe("PriorityListeningCard", () => {
  it("显示材料、阶段、步骤和继续入口", () => {
    render(<PriorityListeningCard priority={priority} />);

    expect(screen.getByRole("heading", { name: "继续 早晨的行动" })).toBeTruthy();
    expect(screen.getByText("第 5 阶 · D4 · 跟读")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "继续听说训练" }).getAttribute("href"),
    ).toBe("/listening/listening-test");
  });
});
