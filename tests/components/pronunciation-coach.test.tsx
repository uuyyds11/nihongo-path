import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SessionQuestionCard } from "@/components/learning/session-question-card";
import { PronunciationCoach } from "@/components/pronunciation/pronunciation-coach";
import { pronunciationCoaches } from "@/lib/curriculum/pronunciation-coach";
import type { SessionTaskRecord } from "@/lib/learning/core-types";

describe("PronunciationCoach", () => {
  it("renders complete, slow, phrase, recording, and assessment controls", () => {
    render(<PronunciationCoach coach={pronunciationCoaches[0]} />);

    expect(screen.getByRole("region", { name: "日语发音教练" })).toBeTruthy();
    expect(screen.getByText("正常速度")).toBeTruthy();
    expect(screen.getByText("慢速练习")).toBeTruthy();
    expect(screen.getByText("逐段跟读")).toBeTruthy();
    expect(screen.getByText("一个音一个音教")).toBeTruthy();
    expect(screen.getByRole("button", { name: "开始逐音教读" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "播放单音 は ha" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "播放小段 はじめ" })).toBeTruthy();
    expect(screen.getByText("录音对照")).toBeTruthy();
    expect(screen.getByRole("button", { name: "我读稳了" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "还要练" })).toBeTruthy();
  });

  it("plays one mora and resets the lesson when the phrase changes", () => {
    const play = vi
      .spyOn(window.HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    render(<PronunciationCoach coach={pronunciationCoaches[0]} />);

    fireEvent.click(screen.getByRole("button", { name: "播放单音 は ha" }));
    expect(screen.getByRole("status").textContent).toContain("正在读：は（ha）");
    expect(play).toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "2. わたしは りんです。" }),
    );
    expect(screen.getByRole("button", { name: "播放单音 わ wa" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "播放单音 は ha" })).toBeNull();

    play.mockRestore();
  });

  it("shows a native audio fallback when automatic mora playback is blocked", async () => {
    const play = vi
      .spyOn(window.HTMLMediaElement.prototype, "play")
      .mockRejectedValue(new Error("autoplay blocked"));
    render(<PronunciationCoach coach={pronunciationCoaches[0]} />);

    fireEvent.click(screen.getByRole("button", { name: "播放单音 は ha" }));

    await waitFor(() => {
      expect(screen.getByText("当前浏览器阻止了自动播放，请使用下方控件播放这个单音。")).toBeTruthy();
    });
    expect(screen.getByLabelText("手动播放 は")).toBeTruthy();

    play.mockRestore();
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
    const link = screen.getByRole("link", { name: "开始听说训练" });
    expect(link.getAttribute("href")).toBe(
      "/listening/speaking-self-introduction?sessionId=session-1&taskId=task-speaking",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
