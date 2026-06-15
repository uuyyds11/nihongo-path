import type { DictationRating, DictationResult } from "@/lib/listening/types";

const removableCharacters = /[\s\u3000、。！？!?「」『』（）()［］【】〈〉《》・…‥,.;:：；'"“”‘’]/gu;

export function normalizeJapaneseDictation(value: string): string {
  return value
    .normalize("NFKC")
    .replace(removableCharacters, "")
    .replace(/[\u30a1-\u30f6]/gu, (character) =>
      String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .toLowerCase();
}

export function calculateLevenshteinDistance(
  left: string,
  right: string,
): number {
  if (left === right) return 0;
  if (!left) return [...right].length;
  if (!right) return [...left].length;

  const leftCharacters = [...left];
  const rightCharacters = [...right];
  let previous = Array.from(
    { length: rightCharacters.length + 1 },
    (_, index) => index,
  );

  for (let leftIndex = 1; leftIndex <= leftCharacters.length; leftIndex += 1) {
    const current = [leftIndex];
    for (
      let rightIndex = 1;
      rightIndex <= rightCharacters.length;
      rightIndex += 1
    ) {
      const substitutionCost =
        leftCharacters[leftIndex - 1] === rightCharacters[rightIndex - 1]
          ? 0
          : 1;
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + substitutionCost,
      );
    }
    previous = current;
  }

  return previous[rightCharacters.length];
}

export function evaluateDictation(
  expected: string,
  submitted: string,
): DictationResult {
  const normalizedExpected = normalizeJapaneseDictation(expected);
  const normalizedSubmitted = normalizeJapaneseDictation(submitted);
  const distance = calculateLevenshteinDistance(
    normalizedExpected,
    normalizedSubmitted,
  );
  const longestLength = Math.max(
    [...normalizedExpected].length,
    [...normalizedSubmitted].length,
  );
  const score =
    longestLength === 0
      ? 1
      : roundScore(Math.max(0, 1 - distance / longestLength));
  const rating: DictationRating =
    score >= 0.9 ? "steady" : score >= 0.7 ? "partial" : "retry";

  return {
    expected,
    submitted,
    normalizedExpected,
    normalizedSubmitted,
    distance,
    score,
    rating,
    message: feedbackFor(rating),
  };
}

function roundScore(score: number): number {
  return Math.round(score * 10_000) / 10_000;
}

function feedbackFor(rating: DictationRating): string {
  if (rating === "steady") return "听写稳定，可以进入跟读。";
  if (rating === "partial") return "主要内容已听懂，再核对漏听的助词和词尾。";
  return "先慢速重听，再查看原文逐句核对。";
}
