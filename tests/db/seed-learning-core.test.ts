import type { Pool } from "mysql2/promise";
import { describe, expect, it } from "vitest";
import { allKana } from "@/lib/content/kana";
import { kanaCoreSeed } from "@/lib/content/kana-learning-core";
import { seedLearningCore } from "@/lib/db/seed";

type ExecuteCall = {
  sql: string;
  params: unknown[];
};

const callsPerSeed = 2 + allKana.length + allKana.length * 3;
const firstKnowledgeIndex = 2;
const firstTemplateIndex = 2 + allKana.length;

function createFakePool() {
  const calls: ExecuteCall[] = [];
  const db = {
    execute: async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params: [...params] });
      return [[], []];
    },
  } as unknown as Pool;

  return { db, calls };
}

function insertedTable(sql: string) {
  return sql.match(/INSERT INTO\s+(\w+)/)?.[1];
}

function expectParameterized(call: ExecuteCall, expectedParamCount: number) {
  expect(call.params).toHaveLength(expectedParamCount);
  expect(call.sql.match(/\?/g) ?? []).toHaveLength(expectedParamCount);
}

function normalizeDates(calls: ExecuteCall[]) {
  return calls.map((call) => ({
    sql: call.sql,
    params: call.params.map((param) => (param instanceof Date ? "<date>" : param)),
  }));
}

describe("seedLearningCore", () => {
  it("executes ordered parameterized upserts with valid JSON payloads", async () => {
    const { db, calls } = createFakePool();

    await seedLearningCore(db);

    expect(calls).toHaveLength(callsPerSeed);
    expect(calls.map((call) => insertedTable(call.sql))).toEqual([
      "courses",
      "topics",
      ...Array(allKana.length).fill("knowledge_items"),
      ...Array(allKana.length * 3).fill("question_templates"),
    ]);
    expect(calls.every((call) => call.sql.includes("ON DUPLICATE KEY UPDATE"))).toBe(true);

    const courseCall = calls[0];
    expectParameterized(courseCall, 8);
    expect(courseCall.params[6]).toBeInstanceOf(Date);
    expect(courseCall.params[7]).toBeInstanceOf(Date);
    const courseDuplicateClause = courseCall.sql.split("ON DUPLICATE KEY UPDATE")[1];
    expect(courseDuplicateClause).not.toContain("createdAt");
    expect(courseDuplicateClause).toContain("updatedAt = VALUES(updatedAt)");

    const topicCall = calls[1];
    expectParameterized(topicCall, 9);
    expect(JSON.parse(topicCall.params[7] as string)).toEqual(kanaCoreSeed.topic.masteryWeights);

    const knowledgeCall = calls[firstKnowledgeIndex];
    expectParameterized(knowledgeCall, 9);
    expect(knowledgeCall.params[0]).toBe(allKana[0].id);
    expect(JSON.parse(knowledgeCall.params[5] as string)).toEqual(allKana[0]);

    const templateCall = calls[firstTemplateIndex];
    expectParameterized(templateCall, 8);
    expect(templateCall.params[0]).toBe(`${allKana[0].id}-typed-recall`);
    expect(JSON.parse(templateCall.params[3] as string)).toEqual(
      kanaCoreSeed.questionTemplates[0].prompt
    );
    expect(JSON.parse(templateCall.params[4] as string)).toEqual(
      kanaCoreSeed.questionTemplates[0].answer
    );
  });

  it("produces deterministic repeatable upserts apart from Date values", async () => {
    const { db, calls } = createFakePool();

    await seedLearningCore(db);
    await seedLearningCore(db);

    expect(calls).toHaveLength(callsPerSeed * 2);
    const firstRun = calls.slice(0, callsPerSeed);
    const secondRun = calls.slice(callsPerSeed);

    expect(normalizeDates(secondRun)).toEqual(normalizeDates(firstRun));
    expect(secondRun.every((call) => call.sql.includes("ON DUPLICATE KEY UPDATE"))).toBe(true);
  });
});
