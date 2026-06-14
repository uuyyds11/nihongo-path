import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SessionQuestionCard } from "@/components/learning/session-question-card";
import { PronunciationCoach } from "@/components/pronunciation/pronunciation-coach";
import { pronunciationCoaches } from "@/lib/curriculum/pronunciation-coach";
import type { SessionTaskRecord } from "@/lib/learning/core-types";

describe("PronunciationCoach", () => {
  it("renders complete, slow, phrase, recording, and assessment controls", () => {
    render(<PronunciationCoach coach={pronunciationCoaches[0]} />);

    expect(screen.getByText("正常速度")).toBeTruthy();
    expect(screen.getByText("慢速练习")).toBeTruthy();
    expect(screen.getByText("逐段跟读")).toBeTruthy();
    expect(screen.getByText("录音对照")).toBeTruthy();
    expect(screen.getByRole("button", { name: "我读稳了" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "还要练" })).toBeTruthy();
  });

  it("changes the selected phrase and reports an assessment", () => {
    const onAssess = vi.fn();
    render(
      <PronunciationCoach coach={pronunciationCoaches[0]} onAssess={onAssess} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "2. わたしは りんです。" }),
    );
    expect(screen.getByText("watashi wa rin desu")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "还要练" }));
    expect(onAssess).toHaveBeenCalledWith("needs_practice");
    expect(screen.getByRole("status").textContent).toContain("稍后继续练");
  });

  it("replaces the generic answer input for a speaking session task", () => {
    const onSubmit = vi.fn();
    const task: SessionTaskRecord = {
      id: "task-speaking",
      sessionId: "session-1",
      userId: "user-1",
      orderIndex: 1,
      segment: "lesson",
      status: "pending",
      knowledgeItemId: "speaking-self-introduction",
      questionTemplateId: "question-speaking-self-introduction-speaking_self_rating",
      questionType: "speaking_self_rating",
      prompt: { instruction: "完成跟读" },
      answer: { accepted: ["steady"] },
      sourceTaskId: null,
      availableAtOrder: null,
      result: null,
      completedAt: null,
    };

    render(
      <SessionQuestionCard task={task} disabled={false} onSubmit={onSubmit} />,
    );

    expect(screen.queryByLabelText("你的答案")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "我读稳了" }));
    expect(onSubmit).toHaveBeenCalledWith("steady", expect.any(Number));
  });
});
