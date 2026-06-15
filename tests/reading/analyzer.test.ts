import { describe, expect, it } from "vitest";
import {
  analyzeReadingText,
  segmentJapaneseText,
  splitJapaneseSentences,
} from "@/lib/reading/analyzer";

describe("reading analyzer", () => {
  it("splits Japanese sentences and preserves terminal punctuation", () => {
    expect(splitJapaneseSentences("意見があります。理由は二つあります！\n続けますか？")).toEqual([
      "意見があります。",
      "理由は二つあります！",
      "続けますか？",
    ]);
  });

  it("segments text without dropping visible characters", () => {
    const source = "日本語を勉強します。";
    expect(segmentJapaneseText(source).map((token) => token.text).join("")).toBe(source);
  });

  it("attaches only reliable local dictionary matches", () => {
    const result = analyzeReadingText("意見と未知語。", [{
      knowledgeItemId: "word-opinion",
      surface: "意見",
      reading: "いけん",
      meaning: "意见",
      courseCode: "N3",
    }]);
    expect(result[0]?.tokens.find((token) => token.text === "意見")?.entry?.meaning).toBe("意见");
    expect(result[0]?.tokens.find((token) => token.text.includes("未知"))?.entry).toBeNull();
  });
});
