import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OutputLibrary } from "@/components/output/output-library";
import type { OutputTaskSummary } from "@/lib/output/types";

function task(
  id: string,
  level: OutputTaskSummary["level"],
  title: string,
): OutputTaskSummary {
  return {
    id,
    level,
    topicId: `topic-${level}`,
    topicCode: `topic-${level}`,
    topicTitle: `${level.toUpperCase()} 主题`,
    title,
    scenario: "围绕场景组织表达。",
    sourceType: "curriculum_speaking",
    sourceId: `source-${id}`,
    taskType: "sentence_build",
    prompt: "请造句。",
    keywords: ["学校", "行きます"],
    targetPatterns: ["〜ます"],
    sampleAnswer: "今日は学校へ行きます。",
    coachingNotes: ["先说人物和动作。"],
    relatedKnowledgeItemIds: ["item-1"],
    difficulty: 1,
    progress: {
      userId: "local-user",
      taskId: id,
      level,
      taskType: "sentence_build",
      sourceType: "curriculum_speaking",
      sourceId: `source-${id}`,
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
}

describe("OutputLibrary", () => {
  it("filters output tasks by JLPT level", () => {
    render(
      <OutputLibrary
        tasks={[
          task("output-n5", "n5", "N5 自我介绍造句"),
          task("output-n4", "n4", "N4 周末计划造句"),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "N4" }));
    expect(screen.getByRole("link", { name: /N4 周末计划造句/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /N5 自我介绍造句/ })).toBeNull();
  });
});
