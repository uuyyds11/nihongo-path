import { describe, expect, it } from "vitest";
import { n5Curriculum } from "@/lib/curriculum";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("n5 curriculum catalog", () => {
  it("exports all three topics in route order", () => {
    expect(n5Curriculum.map((definition) => definition.topic.code)).toEqual([
      "greetings-self-introduction",
      "numbers-time",
      "family-daily-life",
    ]);
  });

  it("has globally unique identifiers and no validation issues", () => {
    expect(validateCurriculum([...n5Curriculum])).toEqual([]);
  });
});
