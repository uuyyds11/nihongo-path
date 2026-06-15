import type { Pool } from "mysql2/promise";
import { describe, expect, it } from "vitest";
import {
  n1Curriculum,
  n2Curriculum,
  n3Curriculum,
  n4Curriculum,
  n5Curriculum,
} from "@/lib/curriculum";
import {
  seedAdvancedCurriculum,
  seedN4Curriculum,
  seedN5Curriculum,
} from "@/lib/db/seed";

describe("seedN5Curriculum", () => {
  it("writes every curriculum table with parameterized JSON payloads", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const db = {
      execute: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        return [[], []];
      },
    } as unknown as Pool;

    await seedN5Curriculum(db);

    const sql = calls.map((call) => call.sql).join("\n");
    for (const table of [
      "topics",
      "lesson_units",
      "lesson_unit_items",
      "knowledge_items",
      "question_templates",
      "explanations",
      "confusion_links",
    ]) {
      expect(sql).toContain(table);
    }
    expect(calls.filter((call) => call.sql.includes("DELETE FROM lesson_unit_items"))).toHaveLength(
      n5Curriculum.reduce((count, topic) => count + topic.lessons.length, 0),
    );
    expect(
      calls
        .filter((call) => call.sql.includes("question_templates"))
        .every((call) => typeof call.params[3] === "string" && typeof call.params[4] === "string"),
    ).toBe(true);
  });

  it("writes the N4 course and every N4 topic", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const db = {
      execute: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        return [[], []];
      },
    } as unknown as Pool;

    await seedN4Curriculum(db);

    expect(calls.some((call) => call.sql.includes("INSERT INTO courses"))).toBe(true);
    expect(calls.some((call) => call.params.includes("course-n4"))).toBe(true);
    expect(calls.filter((call) => call.sql.includes("INSERT INTO topics"))).toHaveLength(
      n4Curriculum.length,
    );
    expect(calls.filter((call) => call.sql.includes("DELETE FROM lesson_unit_items"))).toHaveLength(
      n4Curriculum.reduce((count, topic) => count + topic.lessons.length, 0),
    );
  });

  it("writes all N3-N1 courses and topics", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const db = {
      execute: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        return [[], []];
      },
    } as unknown as Pool;

    await seedAdvancedCurriculum(db);

    for (const courseId of ["course-n3", "course-n2", "course-n1"]) {
      expect(calls.some((call) => call.params.includes(courseId))).toBe(true);
    }
    expect(calls.filter((call) => call.sql.includes("INSERT INTO topics"))).toHaveLength(
      n3Curriculum.length + n2Curriculum.length + n1Curriculum.length,
    );
  });
});
