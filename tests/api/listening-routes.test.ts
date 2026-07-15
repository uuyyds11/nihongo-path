import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getListeningLesson: vi.fn(),
  recordListeningLessonAction: vi.fn(),
  completeListeningStage: vi.fn(),
  completeListeningLesson: vi.fn(),
}));

vi.mock("@/lib/learning/listening-lesson-service", () => service);

import { GET } from "@/app/api/listening/[knowledgeItemId]/route";
import { POST as action } from "@/app/api/listening/[knowledgeItemId]/action/route";
import { POST as completeStage } from "@/app/api/listening/[knowledgeItemId]/complete-stage/route";
import { POST as complete } from "@/app/api/listening/[knowledgeItemId]/complete/route";

const context = { params: Promise.resolve({ knowledgeItemId: "speaking-self-introduction" }) };
const stored = { currentStage: "blind_listen" };

function request(path: string, body: unknown) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("listening lesson routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    service.getListeningLesson.mockResolvedValue(stored);
    service.recordListeningLessonAction.mockResolvedValue(stored);
    service.completeListeningStage.mockResolvedValue(stored);
    service.completeListeningLesson.mockResolvedValue({ progress: stored, assessment: "steady" });
  });

  it("loads the shared lesson progress", async () => {
    const response = await GET(new Request("http://localhost/api/listening/x"), context);
    expect(response.status).toBe(200);
    expect(service.getListeningLesson).toHaveBeenCalledWith({
      userId: "local-user",
      knowledgeItemId: "speaking-self-introduction",
    });
  });

  it("records a validated lesson action", async () => {
    const response = await action(request("/action", {
      type: "audio_completed",
      stage: "blind_listen",
      audioId: "speaking-self-introduction-normal",
    }), context);
    expect(response.status).toBe(200);
    expect(service.recordListeningLessonAction).toHaveBeenCalledWith(expect.objectContaining({
      action: expect.objectContaining({ type: "audio_completed" }),
    }));
  });

  it("rejects malformed actions before the service", async () => {
    const response = await action(request("/action", { type: "invented" }), context);
    expect(response.status).toBe(400);
    expect(service.recordListeningLessonAction).not.toHaveBeenCalled();
  });

  it("completes the authoritative current stage", async () => {
    const response = await completeStage(request("/complete-stage", {
      expectedStage: "blind_listen",
    }), context);
    expect(response.status).toBe(200);
    expect(service.completeListeningStage).toHaveBeenCalledWith(expect.objectContaining({
      expectedStage: "blind_listen",
    }));
  });

  it("accepts only supported final assessments", async () => {
    const invalid = await complete(request("/complete", { assessment: "perfect" }), context);
    expect(invalid.status).toBe(400);

    const valid = await complete(request("/complete", { assessment: "needs_practice" }), context);
    expect(valid.status).toBe(200);
  });

  it("maps domain errors to client errors", async () => {
    service.getListeningLesson.mockRejectedValue(new Error("Unsupported listening lesson."));
    const response = await GET(new Request("http://localhost/api/listening/x"), context);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Unsupported listening lesson." });
  });
});
