import { stat } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listeningCatalog } from "@/lib/listening/catalog";

describe("listening audio assets", () => {
  it("provides a non-empty local MP3 for every listening track", async () => {
    for (const track of listeningCatalog) {
      const filePath = path.join(
        process.cwd(),
        "public",
        track.audioPath.replace(/^\//, ""),
      );
      const file = await stat(filePath);
      expect(file.size, track.knowledgeItemId).toBeGreaterThan(1_000);
    }
  });
});

