import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getOrCreateTodaySession: vi.fn(),
  updateDailyGoal: vi.fn(),
  submitSessionAnswer: vi.fn(),
  completeSession: vi.fn(),
}));

vi.mock("@/lib/learning/session-service", () => mocks);

function postRequest(
  path: string,
  body: unknown,
  idempotencyKey?: string,
): Request {
  const headers = new Headers({ "content-type": "application/json" });

  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }

  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("session API routes", () => {
  beforeEach(() => {
    vi.resetModules();

    for (const mock of Object.values(mocks)) {
      mock.mockReset();
    }
  });

  it("returns today's created or resumed session", async () => {
    const payload = {
      session: { id: "session-1", status: "active" },
      tasks: [{ id: "task-1", status: "pending" }],
    };
    mocks.getOrCreateTodaySession.mockResolvedValue(payload);
    const route = await import("@/app/api/session/today/route");

    const response = await route.GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
    expect(mocks.getOrCreateTodaySession).toHaveBeenCalledWith({
      userId: "local-user",
    });
  });

  it("updates a valid daily goal and rejects invalid values", async () => {
    mocks.updateDailyGoal.mockResolvedValue({
      userId: "local-user",
      targetMinutes: 20,
      updatedAt: "2026-06-11T09:00:00.000Z",
    });
    const route = await import("@/app/api/session/goal/route");

    const validResponse = await route.POST(
      postRequest("/api/session/goal", { targetMinutes: 20 }),
    );
    const invalidResponse = await route.POST(
      postRequest("/api/session/goal", { targetMinutes: 30 }),
    );

    expect(validResponse.status).toBe(200);
    expect(mocks.updateDailyGoal).toHaveBeenCalledWith({
      userId: "local-user",
      targetMinutes: 20,
    });
    expect(invalidResponse.status).toBe(400);
  });

  it("requires an idempotency key for session answers", async () => {
    const route = await import("@/app/api/session/answer/route");

    const response = await route.POST(
      postRequest("/api/session/answer", {
        sessionId: "session-1",
        taskId: "task-1",
        submittedAnswer: "a",
        responseTimeMs: 900,
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.submitSessionAnswer).not.toHaveBeenCalled();
  });

  it("submits an answer and returns feedback plus the next task", async () => {
    const payload = {
      task: { id: "task-1", status: "completed" },
      feedback: { kind: "correct", acceptedAnswer: "a", message: "回答正确。" },
      nextTask: { id: "task-2", status: "pending" },
      completed: false,
    };
    mocks.submitSessionAnswer.mockResolvedValue(payload);
    const route = await import("@/app/api/session/answer/route");

    const response = await route.POST(
      postRequest(
        "/api/session/answer",
        {
          sessionId: "session-1",
          taskId: "task-1",
          submittedAnswer: "a",
          responseTimeMs: 900,
        },
        "answer-key-1",
      ),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
    expect(mocks.submitSessionAnswer).toHaveBeenCalledWith({
      userId: "local-user",
      sessionId: "session-1",
      taskId: "task-1",
      idempotencyKey: "answer-key-1",
      submittedAnswer: "a",
      responseTimeMs: 900,
    });
  });

  it("completes a session and returns its summary", async () => {
    const payload = {
      session: { id: "session-1", status: "completed" },
      summary: { completedTaskCount: 3, correctCount: 2, incorrectCount: 1 },
    };
    mocks.completeSession.mockResolvedValue(payload);
    const route = await import("@/app/api/session/complete/route");

    const response = await route.POST(
      postRequest("/api/session/complete", { sessionId: "session-1" }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
    expect(mocks.completeSession).toHaveBeenCalledWith({
      userId: "local-user",
      sessionId: "session-1",
    });
  });
});
