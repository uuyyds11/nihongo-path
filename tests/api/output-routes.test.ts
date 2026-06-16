import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getOutputLibrary: vi.fn(),
  getOutputWorkspace: vi.fn(),
  trackOutputEvent: vi.fn(),
  submitOutputPractice: vi.fn(),
  submitOutputSelfRating: vi.fn(),
}));

vi.mock("@/lib/output/service", () => mocks);

const knownId = "output-greetings-self-introduction-retell";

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

describe("output API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.values(mocks).forEach((mock) => mock.mockReset());
  });

  it("returns the output catalog", async () => {
    mocks.getOutputLibrary.mockResolvedValue([{ id: knownId }]);
    const route = await import("@/app/api/output/route");
    const response = await route.GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      tasks: [{ id: knownId }],
    });
  });

  it("returns a workspace and reports missing tasks as 404", async () => {
    mocks.getOutputWorkspace
      .mockResolvedValueOnce({ id: knownId })
      .mockResolvedValueOnce(undefined);
    const route = await import("@/app/api/output/[taskId]/route");

    const found = await route.GET(new Request("http://localhost"), {
      params: Promise.resolve({ taskId: knownId }),
    });
    const missing = await route.GET(new Request("http://localhost"), {
      params: Promise.resolve({ taskId: "missing" }),
    });

    expect(found.status).toBe(200);
    expect(missing.status).toBe(404);
  });

  it("requires idempotency keys for write routes", async () => {
    const route = await import("@/app/api/output/[taskId]/event/route");
    const response = await route.POST(
      postRequest(`/api/output/${knownId}/event`, { eventType: "reveal_hint" }),
      { params: Promise.resolve({ taskId: knownId }) },
    );
    expect(response.status).toBe(400);
    expect(mocks.trackOutputEvent).not.toHaveBeenCalled();
  });

  it("records valid output events", async () => {
    mocks.trackOutputEvent.mockResolvedValue({ duplicate: false });
    const route = await import("@/app/api/output/[taskId]/event/route");
    const response = await route.POST(
      postRequest(
        `/api/output/${knownId}/event`,
        { eventType: "reveal_sample" },
        "event-1",
      ),
      { params: Promise.resolve({ taskId: knownId }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.trackOutputEvent).toHaveBeenCalledWith({
      taskId: knownId,
      eventType: "reveal_sample",
      idempotencyKey: "event-1",
    });
  });

  it("submits practice text and self rating payloads", async () => {
    mocks.submitOutputPractice.mockResolvedValue({ evaluation: { rating: "pass" } });
    mocks.submitOutputSelfRating.mockResolvedValue({ rating: "steady" });
    const submitRoute = await import("@/app/api/output/[taskId]/submit/route");
    const selfRatingRoute = await import("@/app/api/output/[taskId]/self-rating/route");

    const submitResponse = await submitRoute.POST(
      postRequest(
        `/api/output/${knownId}/submit`,
        { submitted: "今日は学校へ行きます。", responseTimeMs: 1200 },
        "submit-1",
      ),
      { params: Promise.resolve({ taskId: knownId }) },
    );
    const ratingResponse = await selfRatingRoute.POST(
      postRequest(
        `/api/output/${knownId}/self-rating`,
        { rating: "steady", responseTimeMs: 800 },
        "rating-1",
      ),
      { params: Promise.resolve({ taskId: knownId }) },
    );

    expect(submitResponse.status).toBe(200);
    expect(ratingResponse.status).toBe(200);
    expect(mocks.submitOutputPractice).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: "submit-1" }),
    );
    expect(mocks.submitOutputSelfRating).toHaveBeenCalledWith(
      expect.objectContaining({ rating: "steady" }),
    );
  });

  it("returns 404 before writing an unknown task", async () => {
    const route = await import("@/app/api/output/[taskId]/submit/route");
    const response = await route.POST(
      postRequest(
        "/api/output/missing/submit",
        { submitted: "test", responseTimeMs: 500 },
        "submit-missing",
      ),
      { params: Promise.resolve({ taskId: "missing" }) },
    );
    expect(response.status).toBe(404);
    expect(mocks.submitOutputPractice).not.toHaveBeenCalled();
  });
});
