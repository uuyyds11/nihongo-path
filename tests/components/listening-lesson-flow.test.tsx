import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));

import { ListeningLessonFlow } from "@/components/listening/listening-lesson-flow";
import { pronunciationCoaches } from "@/lib/curriculum/pronunciation-coach";
import type { ListeningLessonProgress } from "@/lib/learning/listening-lesson";

const coach = pronunciationCoaches.find((item) => item.knowledgeItemId === "speaking-self-introduction")!;

function progress(overrides: Partial<ListeningLessonProgress> = {}): ListeningLessonProgress {
  return {
    userId: "local-user",
    knowledgeItemId: coach.knowledgeItemId,
    currentStage: "blind_listen",
    currentPhraseIndex: 0,
    stageState: {},
    startedAt: "2026-07-14T08:00:00.000Z",
    updatedAt: "2026-07-14T08:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function response(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  }));
}

describe("ListeningLessonFlow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    navigation.push.mockReset();
    navigation.refresh.mockReset();
  });

  it("restores the persisted stage and phrase after refresh", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => response(progress({
      currentStage: "shadowing",
      currentPhraseIndex: 1,
      stageState: { shadowedPhraseIds: [coach.phrases[0].id] },
    }))));

    render(<ListeningLessonFlow coach={coach} />);

    expect(await screen.findByRole("heading", { name: "听一句，跟一句" })).toBeTruthy();
    expect(screen.getByRole("button", { pressed: true }).textContent).toContain(
      coach.phrases[1].japanese,
    );
  });

  it("submits a completed Today lesson with a stable idempotency key", async () => {
    const completed = progress({ currentStage: "completed", completedAt: "2026-07-14T08:10:00.000Z" });
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => response(completed))
      .mockImplementationOnce(() => response({ progress: completed, assessment: "needs_practice" }))
      .mockImplementationOnce(() => response({ completed: false }));
    vi.stubGlobal("fetch", fetchMock);

    render(<ListeningLessonFlow coach={coach} sessionId="session-1" taskId="task-2" />);
    fireEvent.click(await screen.findByRole("button", { name: "还需要练习" }));

    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/today"));
    const sessionRequest = fetchMock.mock.calls[2];
    expect(sessionRequest[0]).toBe("/api/session/answer");
    expect((sessionRequest[1] as RequestInit).headers).toMatchObject({
      "Idempotency-Key": "listening-session-1-task-2",
    });
  });

  it("keeps the stage visible and offers retry after a save failure", async () => {
    const ready = progress({ stageState: { blindAudioCompleted: true } });
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => response(ready))
      .mockImplementationOnce(() => response({ error: "暂时无法保存" }, 500))
      .mockImplementationOnce(() => response({ ...ready, currentStage: "intensive_listen" }));
    vi.stubGlobal("fetch", fetchMock);

    render(<ListeningLessonFlow coach={coach} />);
    fireEvent.click(await screen.findByRole("button", { name: "进入下一阶段" }));
    expect((await screen.findByRole("alert")).textContent).toContain("暂时无法保存");
    expect(screen.getByRole("heading", { name: "先只听声音" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "重试保存" }));
    expect(await screen.findByRole("heading", { name: "逐句听清内容" })).toBeTruthy();
  });
});
