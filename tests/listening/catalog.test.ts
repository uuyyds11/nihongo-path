import { describe, expect, it } from "vitest";
import {
  getListeningTrack,
  listeningCatalog,
  splitListeningSentences,
} from "@/lib/listening/catalog";

describe("listening catalog", () => {
  it("collects active listening material for every JLPT level", () => {
    expect(new Set(listeningCatalog.map((track) => track.level))).toEqual(
      new Set(["n5", "n4", "n3", "n2", "n1"]),
    );
    expect(listeningCatalog.length).toBeGreaterThanOrEqual(10);
  });

  it("builds stable local audio paths and usable transcript metadata", () => {
    for (const track of listeningCatalog) {
      expect(track.audioPath).toBe(
        `/audio/listening/${encodeURIComponent(track.knowledgeItemId)}.mp3`,
      );
      expect(track.transcript.length).toBeGreaterThan(0);
      expect(track.sentences.length).toBeGreaterThan(0);
      expect(track.summary.length).toBeGreaterThan(0);
      expect(track.focus.length).toBeGreaterThan(0);
      expect(getListeningTrack(track.knowledgeItemId)).toEqual(track);
    }
  });

  it("splits Japanese sentences without losing terminal punctuation", () => {
    expect(
      splitListeningSentences(
        "会議は三時からです。資料を持ってきてください！分かりましたか？",
      ),
    ).toEqual([
      "会議は三時からです。",
      "資料を持ってきてください！",
      "分かりましたか？",
    ]);
  });
});

