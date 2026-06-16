import { describe, expect, it } from "vitest";
import {
  evaluateOutputSubmission,
  normalizeOutputSubmission,
} from "@/lib/output/evaluation";

describe("output evaluation", () => {
  it("normalizes width, punctuation, and spacing", () => {
    expect(normalizeOutputSubmission(" テスト、 です。 ")).toBe("テストです");
    expect(normalizeOutputSubmission("わたし　は\n学生です！")).toBe("わたしは学生です");
  });

  it("passes when content and keywords are present", () => {
    const result = evaluateOutputSubmission(
      {
        taskType: "sentence_build",
        keywords: ["学校", "行きます"],
      },
      "今日は 学校へ 行きます。",
    );
    expect(result.rating).toBe("pass");
    expect(result.accepted).toBe(true);
    expect(result.matchedKeywords).toContain("学校");
  });

  it("returns almost when the answer has some structure but misses the keyword", () => {
    const result = evaluateOutputSubmission(
      {
        taskType: "retell",
        keywords: ["会議"],
      },
      "三時から始まって資料もあります",
    );
    expect(result.rating).toBe("almost");
    expect(result.accepted).toBe(false);
    expect(result.missingKeywords).toEqual(["会議"]);
  });

  it("returns retry when the answer is too short", () => {
    const result = evaluateOutputSubmission(
      {
        taskType: "micro_writing",
        keywords: ["旅行"],
      },
      "楽しい",
    );
    expect(result.rating).toBe("retry");
    expect(result.accepted).toBe(false);
  });
});
