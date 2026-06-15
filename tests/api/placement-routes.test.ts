import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getOrCreatePlacement: vi.fn(),
  submitPlacementAnswer: vi.fn(),
  completePlacement: vi.fn(),
  saveManualLearningPath: vi.fn(),
  getLearningPath: vi.fn(),
}));

vi.mock("@/lib/placement/service", () => mocks);

function request(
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

describe("placement API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.values(mocks).forEach((mock) => mock.mockReset());
  });

  it("creates or resumes a placement attempt", async () => {
    mocks.getOrCreatePlacement.mockResolvedValue({ attempt: { id: "a1" } });
    const route = await import("@/app/api/placement/route");
    const response = await route.GET();

    expect(response.status).toBe(200);
    expect(mocks.getOrCreatePlacement).toHaveBeenCalledWith({
      userId: "local-user",
    });
  });

  it("requires an idempotency key for placement answers", async () => {
    const route = await import("@/app/api/placement/answer/route");
    const response = await route.POST(
      request("/api/placement/answer", {
        attemptId: "a1",
        questionTemplateId: "q1",
        submittedAnswer: "a",
        uncertain: false,
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.submitPlacementAnswer).not.toHaveBeenCalled();
  });

  it("accepts a valid manual level and rejects n0", async () => {
    mocks.saveManualLearningPath.mockResolvedValue({
      preference: { currentLevel: "n3" },
    });
    const route = await import("@/app/api/learning-path/route");

    expect(
      (await route.POST(request("/api/learning-path", { level: "n3" })))
        .status,
    ).toBe(200);
    expect(
      (await route.POST(request("/api/learning-path", { level: "n0" })))
        .status,
    ).toBe(400);
  });
});
