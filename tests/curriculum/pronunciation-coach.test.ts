import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { n4Curriculum, n5Curriculum } from "@/lib/curriculum";
import {
  getPronunciationCoach,
  pronunciationCoaches,
} from "@/lib/curriculum/pronunciation-coach";

describe("N5 pronunciation coaches", () => {
  const speakingItems = n5Curriculum.flatMap((topic) =>
    topic.knowledgeItems.filter((item) => item.kind === "speaking"),
  );

  it("defines exactly one coach for every speaking item", () => {
    const n5Coaches = pronunciationCoaches.filter((coach) => coach.level === "n5");
    expect(n5Coaches).toHaveLength(speakingItems.length);
    expect(new Set(pronunciationCoaches.map((coach) => coach.knowledgeItemId)).size).toBe(
      pronunciationCoaches.length,
    );
    for (const item of speakingItems) {
      expect(getPronunciationCoach(item.id)?.knowledgeItemId).toBe(item.id);
    }
  });

  it("keeps complete ordered phrase coaching metadata", () => {
    for (const coach of pronunciationCoaches) {
      expect(coach.sentence.length).toBeGreaterThan(4);
      expect(coach.reading.length).toBeGreaterThan(4);
      expect(coach.meaning.length).toBeGreaterThan(2);
      expect(coach.rhythmNote.length).toBeGreaterThan(8);
      expect(coach.warnings.length).toBeGreaterThan(0);
      expect(coach.phrases.length).toBeGreaterThan(1);
      expect(new Set(coach.phrases.map((phrase) => phrase.id)).size).toBe(
        coach.phrases.length,
      );
      for (const phrase of coach.phrases) {
        expect(phrase.japanese).not.toBe("");
        expect(phrase.reading).not.toBe("");
        expect(phrase.romaji).not.toBe("");
        expect(phrase.meaning).not.toBe("");
        expect(["none", "short", "full"]).toContain(phrase.pauseAfter);
        expect(phrase.morae.length).toBeGreaterThan(1);
        expect(phrase.practiceGroups.length).toBeGreaterThan(0);
        expect(phrase.practiceGroups.flatMap((group) => group.moraIndexes)).toEqual(
          phrase.morae.map((_, index) => index),
        );
        for (const mora of phrase.morae) {
          expect(mora.kana).not.toBe("");
          expect(mora.romaji).not.toBe("");
          expect(mora.audioKey).not.toBe("");
        }
      }
    }
  });

  it("has local audio for every complete and phrase recording", () => {
    for (const coach of pronunciationCoaches) {
      const audioKeys = [
        coach.normalAudioKey,
        coach.slowAudioKey,
        ...coach.phrases.map((phrase) => phrase.audioKey),
      ];
      for (const audioKey of audioKeys) {
        const path = join(
          process.cwd(),
          "public",
          "audio",
          coach.level,
          "pronunciation",
          `${audioKey}.mp3`,
        );
        expect(existsSync(path), path).toBe(true);
        expect(statSync(path).size, path).toBeGreaterThan(0);
      }
    }
  });

  it("has local audio for every mora", () => {
    for (const coach of pronunciationCoaches) {
      for (const phrase of coach.phrases) {
        for (const mora of phrase.morae) {
          const path = join(
            process.cwd(),
            "public",
            "audio",
            "kana",
            `${mora.audioKey}.mp3`,
          );
          expect(existsSync(path), path).toBe(true);
          expect(statSync(path).size, path).toBeGreaterThan(0);
        }
      }
    }
  });

  it("uses steady as the canonical successful speaking assessment", () => {
    for (const topic of [...n5Curriculum, ...n4Curriculum]) {
      const speakingTemplates = topic.questionTemplates.filter(
        (template) => template.questionType === "speaking_self_rating",
      );
      for (const template of speakingTemplates) {
        expect(template.answer).toEqual({ accepted: ["steady"] });
        expect(template.prompt.coachKnowledgeItemId).toBe(
          template.primaryKnowledgeItemId,
        );
      }
    }
  });

  it("provides phrase and mora coaching for every N4 speaking item", () => {
    const n4SpeakingIds = n4Curriculum.flatMap((topic) =>
      topic.knowledgeItems
        .filter((item) => item.kind === "speaking")
        .map((item) => item.id),
    );

    for (const knowledgeItemId of n4SpeakingIds) {
      const coach = getPronunciationCoach(knowledgeItemId);
      expect(coach).toBeDefined();
      expect(coach?.level).toBe("n4");
      expect(coach?.phrases.length).toBeGreaterThan(1);
      expect(coach?.phrases.every((phrase) => phrase.morae.length > 0)).toBe(true);
    }
  });
});
