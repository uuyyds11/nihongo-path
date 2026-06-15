import { describe, expect, it } from "vitest";
import {
  applyConfirmationResult,
  buildRouteSelection,
} from "@/lib/placement/route-preferences";
import type { RouteConfirmationRecord } from "@/lib/placement/types";

describe("route preferences", () => {
  it("marks lower course topics for confirmation without completing them", () => {
    const result = buildRouteSelection({
      userId: "user-1",
      level: "n3",
      startMode: "manual",
      topics: [
        { id: "n5-a", courseCode: "n5", orderIndex: 1 },
        { id: "n4-a", courseCode: "n4", orderIndex: 1 },
        { id: "n3-a", courseCode: "n3", orderIndex: 1 },
      ],
      now: "2026-06-15T10:00:00.000Z",
    });

    expect(result.preference.currentTopicId).toBe("n3-a");
    expect(result.confirmations.map((item) => item.scopeId)).toEqual([
      "n5-a",
      "n4-a",
    ]);
    expect(
      result.confirmations.every(
        (item) => item.status === "pending_confirmation",
      ),
    ).toBe(true);
  });

  it("confirms a topic after five correct samples", () => {
    let record: RouteConfirmationRecord = {
      userId: "user-1",
      scopeType: "topic",
      scopeId: "n5-a",
      status: "pending_confirmation",
      source: "manual_skip",
      sampledItemCount: 0,
      failedItemCount: 0,
      updatedAt: "2026-06-15T10:00:00.000Z",
    };

    for (let index = 0; index < 5; index += 1) {
      record = applyConfirmationResult(
        record,
        true,
        `2026-06-15T10:0${index}:00.000Z`,
      );
    }

    expect(record.status).toBe("confirmed");
    expect(record.sampledItemCount).toBe(5);
  });

  it("keeps a topic pending after a failed sample", () => {
    const record = applyConfirmationResult(
      {
        userId: "user-1",
        scopeType: "topic",
        scopeId: "n5-a",
        status: "pending_confirmation",
        source: "placement",
        sampledItemCount: 4,
        failedItemCount: 0,
        updatedAt: "2026-06-15T10:00:00.000Z",
      },
      false,
      "2026-06-15T10:05:00.000Z",
    );

    expect(record.status).toBe("pending_confirmation");
    expect(record.failedItemCount).toBe(1);
  });
});
