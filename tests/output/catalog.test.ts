import { describe, expect, it } from "vitest";
import {
  getOutputTask,
  outputCatalog,
} from "@/lib/output/catalog";

describe("output catalog", () => {
  it("builds output tasks for every JLPT level", () => {
    expect(new Set(outputCatalog.map((task) => task.level))).toEqual(
      new Set(["n5", "n4", "n3", "n2", "n1"]),
    );
    expect(outputCatalog.length).toBeGreaterThanOrEqual(15);
  });

  it("creates retell, sentence build, and micro writing tasks", () => {
    expect(new Set(outputCatalog.map((task) => task.taskType))).toEqual(
      new Set(["retell", "sentence_build", "micro_writing"]),
    );
  });

  it("exposes stable task metadata", () => {
    for (const task of outputCatalog) {
      expect(task.id.startsWith("output-")).toBe(true);
      expect(task.title.length).toBeGreaterThan(0);
      expect(task.prompt.length).toBeGreaterThan(0);
      expect(task.sampleAnswer.length).toBeGreaterThan(0);
      expect(task.coachingNotes.length).toBeGreaterThan(0);
      expect(task.relatedKnowledgeItemIds.length).toBeGreaterThan(0);
      expect(getOutputTask(task.id)).toEqual(task);
    }
  });
});
