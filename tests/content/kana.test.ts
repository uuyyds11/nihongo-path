import { describe, expect, it } from "vitest";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { allKana, kanaRows } from "@/lib/content/kana";

describe("kana content", () => {
  it("contains unique IDs for every kana item", () => {
    const ids = allKana.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps the original base kana IDs stable", () => {
    expect(allKana.some((item) => item.id === "kana-a" && item.hiragana === "あ")).toBe(true);
    expect(allKana.some((item) => item.id === "kana-n" && item.hiragana === "ん")).toBe(true);
  });

  it("contains the 46 base kana plus voiced and semi-voiced kana", () => {
    expect(allKana.length).toBe(71);
    expect(allKana.filter((item) => item.soundType === "清音")).toHaveLength(46);
    expect(allKana.filter((item) => item.soundType === "浊音")).toHaveLength(20);
    expect(allKana.filter((item) => item.soundType === "半浊音")).toHaveLength(5);
  });

  it("has pronunciation teaching fields for every item", () => {
    for (const item of allKana) {
      expect(item.pronunciationHint.length).toBeGreaterThan(4);
      expect(item.mouthShape.length).toBeGreaterThan(4);
      expect(item.commonMistake.length).toBeGreaterThan(4);
      expect(item.audioKey).toBe(item.id);
    }
  });

  it("has a non-empty local pronunciation file for every item", () => {
    for (const item of allKana) {
      const audioPath = join(process.cwd(), "public", "audio", "kana", `${item.audioKey}.mp3`);
      expect(existsSync(audioPath), audioPath).toBe(true);
      expect(statSync(audioPath).size, audioPath).toBeGreaterThan(0);
    }
  });

  it("groups kana by learning row", () => {
    expect(kanaRows.map((row) => row.name)).toEqual([
      "あ行",
      "か行",
      "さ行",
      "た行",
      "な行",
      "は行",
      "ま行",
      "や行",
      "ら行",
      "わ行",
      "が行",
      "ざ行",
      "だ行",
      "ば行",
      "ぱ行",
    ]);
  });
});
