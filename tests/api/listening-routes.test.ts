import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getListeningLibrary: vi.fn(),
  getListeningWorkspace: vi.fn(),
  trackListeningEvent: vi.fn(),
  submitListeningDictation: vi.fn(),
  submitListeningShadowing: vi.fn(),
  applyListeningLoopAction: vi.fn(),
  getPriorityListeningLoop: vi.fn(),
}));

vi.mock("@/lib/listening/service", () => mocks);
vi.mock("@/lib/listening/loop-service", () => ({
  applyListeningLoopAction: mocks.applyListeningLoopAction,
  getPriorityListeningLoop: mocks.getPriorityListeningLoop,
}));

const knownId = "listening-introduction-exchange";

function postRequest(
  path: string,
  body: unknown,
  idempotencyKey?: string,
): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("listening API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.values(mocks).forEach((mock) => mock.mockReset());
  });

  it("returns the listening catalog", async () => {
    mocks.getListeningLibrary.mockResolvedValue([{ knowledgeItemId: knownId }]);
    const route = await import("@/app/api/listening/route");
    const response = await route.GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      tracks: [{ knowledgeItemId: knownId }],
    });
  });

  it("returns a workspace and reports missing materials as 404", async () => {
    mocks.getListeningWorkspace
      .mockResolvedValueOnce({ knowledgeItemId: knownId })
      .mockResolvedValueOnce(undefined);
    const route = await import("@/app/api/listening/[knowledgeItemId]/route");

    const found = await route.GET(new Request("http://localhost"), {
      params: Promise.resolve({ knowledgeItemId: knownId }),
    });
    const missing = await route.GET(new Request("http://localhost"), {
      params: Promise.resolve({ knowledgeItemId: "missing" }),
    });

    expect(found.status).toBe(200);
    expect(missing.status).toBe(404);
  });

  it("requires idempotency keys for write routes", async () => {
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/event/route"
    );
    const response = await route.POST(
      postRequest(`/api/listening/${knownId}/event`, { eventType: "play" }),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );
    expect(response.status).toBe(400);
    expect(mocks.trackListeningEvent).not.toHaveBeenCalled();
  });

  it("records a valid playback event", async () => {
    mocks.trackListeningEvent.mockResolvedValue({ duplicate: false });
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/event/route"
    );
    const response = await route.POST(
      postRequest(
        `/api/listening/${knownId}/event`,
        { eventType: "slow_play" },
        "event-1",
      ),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.trackListeningEvent).toHaveBeenCalledWith({
      knowledgeItemId: knownId,
      eventType: "slow_play",
      idempotencyKey: "event-1",
    });
  });

  it("submits dictation and shadowing payloads", async () => {
    mocks.submitListeningDictation.mockResolvedValue({ dictation: { score: 1 } });
    mocks.submitListeningShadowing.mockResolvedValue({ status: "steady" });
    const dictationRoute = await import(
      "@/app/api/listening/[knowledgeItemId]/dictation/route"
    );
    const shadowingRoute = await import(
      "@/app/api/listening/[knowledgeItemId]/shadowing/route"
    );

    const dictationResponse = await dictationRoute.POST(
      postRequest(
        `/api/listening/${knownId}/dictation`,
        { submitted: "はじめまして。", responseTimeMs: 1200 },
        "dictation-1",
      ),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );
    const shadowingResponse = await shadowingRoute.POST(
      postRequest(
        `/api/listening/${knownId}/shadowing`,
        { status: "steady", responseTimeMs: 8000 },
        "shadowing-1",
      ),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );

    expect(dictationResponse.status).toBe(200);
    expect(shadowingResponse.status).toBe(200);
    expect(mocks.submitListeningDictation).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: "dictation-1" }),
    );
    expect(mocks.submitListeningShadowing).toHaveBeenCalledWith(
      expect.objectContaining({ status: "steady" }),
    );
  });

  it("returns 404 before writing an unknown material", async () => {
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/dictation/route"
    );
    const response = await route.POST(
      postRequest(
        "/api/listening/missing/dictation",
        { submitted: "test" },
        "dictation-missing",
      ),
      { params: Promise.resolve({ knowledgeItemId: "missing" }) },
    );
    expect(response.status).toBe(404);
    expect(mocks.submitListeningDictation).not.toHaveBeenCalled();
  });

  it("推进带幂等键的闭环动作", async () => {
    mocks.applyListeningLoopAction.mockResolvedValue({
      duplicate: false,
      progress: { loopPhase: "shadowing" },
    });
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/loop/route"
    );
    const response = await route.POST(
      postRequest(
        `/api/listening/${knownId}/loop`,
        { action: "advance_phase" },
        "loop-1",
      ),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );

    expect(response.status).toBe(200);
    expect(mocks.applyListeningLoopAction).toHaveBeenCalledWith({
      knowledgeItemId: knownId,
      action: "advance_phase",
      value: undefined,
      idempotencyKey: "loop-1",
    });
  });

  it("闭环写接口要求幂等键", async () => {
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/loop/route"
    );
    const response = await route.POST(
      postRequest(`/api/listening/${knownId}/loop`, {
        action: "start_stage",
      }),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );

    expect(response.status).toBe(400);
    expect(mocks.applyListeningLoopAction).not.toHaveBeenCalled();
  });

  it("提前开始复习时返回 409 和准确到期时间", async () => {
    mocks.applyListeningLoopAction.mockRejectedValue({
      status: 409,
      message: "本阶段尚未到期。",
      dueAt: "2026-07-15T08:00:00.000Z",
    });
    const route = await import(
      "@/app/api/listening/[knowledgeItemId]/loop/route"
    );
    const response = await route.POST(
      postRequest(
        `/api/listening/${knownId}/loop`,
        { action: "start_stage" },
        "loop-early",
      ),
      { params: Promise.resolve({ knowledgeItemId: knownId }) },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "本阶段尚未到期。",
      dueAt: "2026-07-15T08:00:00.000Z",
    });
  });

  it("返回今日最高优先级的听力闭环", async () => {
    mocks.getPriorityListeningLoop.mockResolvedValue({
      track: { knowledgeItemId: knownId, title: "自我介绍" },
      progress: { loopStage: "day_4", loopPhase: "shadowing" },
    });
    const route = await import("@/app/api/listening/priority/route");
    const response = await route.GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      priority: {
        track: { knowledgeItemId: knownId },
        progress: { loopStage: "day_4" },
      },
    });
  });
});
