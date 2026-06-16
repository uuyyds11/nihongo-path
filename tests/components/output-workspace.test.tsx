import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OutputWorkspace } from "@/components/output/output-workspace";
import type { OutputWorkspaceData } from "@/lib/output/types";

const data: OutputWorkspaceData = {
  id: "output-test-retell",
  level: "n5",
  topicId: "topic-test",
  topicCode: "test",
  topicTitle: "日常生活",
  title: "早晨复述",
  scenario: "围绕早晨动作完成复述。",
  sourceType: "curriculum_listening",
  sourceId: "listening-test",
  taskType: "retell",
  prompt: "先口头复述，再写一句最关键的信息。",
  keywords: ["学校", "起きます"],
  targetPatterns: ["〜ます"],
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
};

describe("OutputWorkspace", () => {
  it("presents prompt, submission, and self rating sections", () => {
    render(<OutputWorkspace initialData={data} />);
    expect(screen.getAllByRole("heading", { name: "早晨复述" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "组织输出" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "对照修正" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "查看参考" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "提交输出" }).hasAttribute("disabled"),
    ).toBe(true);
  });
});
