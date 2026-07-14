import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListeningWorkspace } from "@/components/listening/listening-workspace";
import type { ListeningWorkspaceData } from "@/lib/listening/types";

const data: ListeningWorkspaceData = {
  knowledgeItemId: "listening-test",
  topicId: "topic-test",
  topicCode: "test",
  topicTitle: "日常生活",
  level: "n5",
  title: "早晨的行动",
  transcript: "六時に起きます。学校へ行きます。",
  summary: "早起后去学校。",
  focus: "听清时间和动作。",
  sentences: ["六時に起きます。", "学校へ行きます。"],
  difficulty: 1,
  audioPath: "/audio/listening/listening-test.mp3",
  nextTrackId: null,
  loop: {
    status: "not_started",
    stage: "initial",
    phase: "blind_listening",
    stageNumber: 1,
    stageCount: 8,
    isDue: false,
    dueAt: null,
  },
  retellingTask: {
    id: "output-test-retell",
    level: "n5",
    topicId: "topic-test",
    topicCode: "test",
    topicTitle: "日常生活",
    title: "早晨的行动复述",
    scenario: "复述听到的早晨行动。",
    sourceType: "curriculum_listening",
    sourceId: "listening-test",
    taskType: "retell",
    prompt: "请复述听到的内容。",
    keywords: ["六時", "学校"],
    targetPatterns: ["に起きます", "へ行きます"],
    sampleAnswer: "六時に起きます。学校へ行きます。",
    coachingNotes: ["先说时间，再说动作。"],
    relatedKnowledgeItemIds: ["listening-test"],
    difficulty: 1,
    nextTaskId: null,
    progress: {
      userId: "local-user",
      taskId: "output-test-retell",
      level: "n5",
      taskType: "retell",
      sourceType: "curriculum_listening",
      sourceId: "listening-test",
      practiceCount: 0,
      completionCount: 0,
      hintRevealCount: 0,
      sampleRevealCount: 0,
      lastSubmission: null,
      lastSelfRating: null,
      status: "new",
      lastPracticedAt: null,
      updatedAt: "1970-01-01T00:00:00.000Z",
    },
  },
  progress: {
    userId: "local-user",
    knowledgeItemId: "listening-test",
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

describe("ListeningWorkspace", () => {
  it("一次只显示当前盲听步骤", () => {
    render(
      <ListeningWorkspace
        initialData={{
          ...data,
          loop: { ...data.loop, status: "in_progress" },
          progress: { ...data.progress, loopStatus: "in_progress" },
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "早晨的行动" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "先完整听一遍" })).toBeTruthy();
    expect(screen.getByText("第 1 阶 · 初学")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "逐句精听" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "跟读并回听" })).toBeNull();
  });

  it("逐句精听恢复上次保存的句子", () => {
    render(
      <ListeningWorkspace
        initialData={{
          ...data,
          loop: {
            ...data.loop,
            status: "in_progress",
            phase: "intensive_listening",
          },
          progress: {
            ...data.progress,
            loopStatus: "in_progress",
            loopPhase: "intensive_listening",
            currentSentenceIndex: 1,
          },
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "逐句精听" })).toBeTruthy();
    expect(screen.getByText("学校へ行きます。")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "先完整听一遍" })).toBeNull();
  });

  it("D7 复习不显示逐句精听阶段", () => {
    render(
      <ListeningWorkspace
        initialData={{
          ...data,
          loop: {
            ...data.loop,
            status: "in_progress",
            stage: "day_7",
            stageNumber: 6,
          },
          progress: {
            ...data.progress,
            loopStatus: "in_progress",
            loopStage: "day_7",
          },
        }}
      />,
    );

    expect(screen.getByText("第 6 阶 · D7")).toBeTruthy();
    expect(screen.queryByText("逐句精听")).toBeNull();
  });
});
