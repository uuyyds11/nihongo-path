import { describe, expect, it } from "vitest";
import {
  n1Curriculum,
  n2Curriculum,
  n3Curriculum,
} from "@/lib/curriculum";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("N3-N1 advanced curriculum", () => {
  const levels = [
    ["N3", n3Curriculum],
    ["N2", n2Curriculum],
    ["N1", n1Curriculum],
  ] as const;

  it.each(levels)("%s contains three complete topics", (_, topics) => {
    expect(topics).toHaveLength(3);
    for (const topic of topics) {
      expect(topic.lessons).toHaveLength(3);
      expect(topic.knowledgeItems.length).toBeGreaterThanOrEqual(8);
      expect(new Set(topic.knowledgeItems.map((item) => item.kind))).toEqual(
        expect.objectContaining(new Set(["vocabulary", "grammar", "listening", "speaking"])),
      );
    }
  });

  it("passes the advanced metadata validator", () => {
    expect(
      validateCurriculum([
        ...n3Curriculum,
        ...n2Curriculum,
        ...n1Curriculum,
      ]),
    ).toEqual([]);
  });

  it("provides substantial N2 reading passages", () => {
    for (const topic of n2Curriculum) {
      const reading = topic.knowledgeItems.find(
        (item) => item.content.contentType === "reading",
      );
      expect(String(reading?.content.passage).length).toBeGreaterThanOrEqual(120);
    }
  });
});
