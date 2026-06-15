import type {
  ReadingDictionaryEntry,
  ReadingSentence,
  ReadingToken,
} from "@/lib/reading/types";

const sentenceBoundary = /[^。！？\r\n]+[。！？]?/g;
const fallbackTokenPattern =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+|[A-Za-z]+|\d+|[^\s]/gu;

export function splitJapaneseSentences(text: string): string[] {
  return (text.match(sentenceBoundary) ?? [])
    .map((part) => part.trim())
    .filter(Boolean);
}

export function segmentJapaneseText(text: string): Array<{ text: string; wordLike: boolean }> {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
    return Array.from(segmenter.segment(text))
      .filter((part) => part.segment.length > 0)
      .map((part) => ({
        text: part.segment,
        wordLike: Boolean(part.isWordLike),
      }));
  }

  return (text.match(fallbackTokenPattern) ?? []).map((part) => ({
    text: part,
    wordLike: /[\p{L}\p{N}]/u.test(part),
  }));
}

export function analyzeReadingText(
  text: string,
  entries: ReadingDictionaryEntry[],
): ReadingSentence[] {
  const dictionary = buildDictionary(entries);

  return splitJapaneseSentences(text).map((sentence, sentenceIndex) => ({
    id: `sentence-${sentenceIndex + 1}`,
    text: sentence,
    tokens: segmentJapaneseText(sentence).map(
      (token): ReadingToken => ({
        ...token,
        entry: token.wordLike ? dictionary.get(normalizeSurface(token.text)) ?? null : null,
      }),
    ),
  }));
}

function buildDictionary(entries: ReadingDictionaryEntry[]): Map<string, ReadingDictionaryEntry> {
  const dictionary = new Map<string, ReadingDictionaryEntry>();
  for (const entry of entries) {
    for (const key of [entry.surface, entry.reading]) {
      if (!key) continue;
      const normalized = normalizeSurface(key);
      if (normalized && !dictionary.has(normalized)) {
        dictionary.set(normalized, entry);
      }
    }
  }
  return dictionary;
}

function normalizeSurface(value: string): string {
  return value.normalize("NFKC").replace(/[、。！？「」『』（）\s]/g, "").trim();
}
