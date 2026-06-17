import { describe, expect, it } from "vitest";
import type { PoolConnection } from "mysql2/promise";
import {
  listConfirmationSampleItemIds,
  mapCurriculumTopicSummaryRow,
} from "@/lib/db/repositories/curriculum-repository";

describe("curriculum repository", () => {
  it("maps numeric topic summary counts", () => {
    expect(
      mapCurriculumTopicSummaryRow({
        id: "topic-greetings",
        courseCode: "n5",
        courseTitle: "JLPT N5",
        courseOrderIndex: "1",
        code: "greetings",
        title: "问候",
        description: "介绍自己",
        orderIndex: "2",
        lessonCount: "5",
        itemCount: "12",
      }),
    ).toEqual({
      id: "topic-greetings",
      courseCode: "n5",
      courseTitle: "JLPT N5",
      courseOrderIndex: 1,
      code: "greetings",
      title: "问候",
      description: "介绍自己",
      orderIndex: 2,
      lessonCount: 5,
      itemCount: 12,
    });
  });

  it("inlines a sanitized confirmation sample limit for MySQL compatibility", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const connection = {
      execute: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        return [[{ id: "item-1" }], []];
      },
    } as unknown as PoolConnection;

    const ids = await listConfirmationSampleItemIds(
      connection,
      "user-1",
      ["topic-1", "topic-2"],
      3,
    );

    expect(ids).toEqual(["item-1"]);
    expect(calls[0].sql.replace(/\s+/g, " ")).toContain("LIMIT 3");
    expect(calls[0].sql).not.toContain("LIMIT ?");
    expect(calls[0].params).toEqual(["user-1", "user-1", "topic-1", "topic-2"]);
  });
});
