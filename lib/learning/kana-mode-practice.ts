import { applyKanaModeAnswer } from "@/lib/learning/kana-srs";
import type { KanaModeProgressRecord, KanaPracticeDirection, KanaPracticeMode, MistakeRecord } from "@/lib/learning/types";

interface ApplyKanaPracticeResultInput {
  progress: KanaModeProgressRecord;
  mistake: MistakeRecord | undefined;
  isCorrect: boolean;
  direction: KanaPracticeDirection;
  today: string;
}

export function emptyMistakeRecord(
  userId: string,
  itemId: string,
  mode: KanaPracticeMode,
  direction: KanaPracticeDirection
): MistakeRecord {
  return {
    id: `${userId}-${itemId}-${mode}-${direction}`,
    userId,
    itemId,
    mode,
    direction,
    wrongCount: 0,
    lastWrongAt: null,
    lastCorrectAt: null,
    active: 0,
  };
}

export function applyKanaPracticeResult(input: ApplyKanaPracticeResultInput) {
  const progress = applyKanaModeAnswer(input.progress, input.isCorrect, input.today);
  const baseMistake = input.mistake ?? emptyMistakeRecord(input.progress.userId, input.progress.itemId, input.progress.mode, input.direction);
  const mistake: MistakeRecord = input.isCorrect
    ? {
        ...baseMistake,
        lastCorrectAt: input.today,
        active: 0,
      }
    : {
        ...baseMistake,
        wrongCount: baseMistake.wrongCount + 1,
        lastWrongAt: input.today,
        active: 1,
      };

  return { progress, mistake };
}

export function isKanaPracticeMode(value: unknown): value is KanaPracticeMode {
  return value === "recognition" || value === "listening" || value === "kana_pair";
}

export function isKanaPracticeDirection(value: unknown): value is KanaPracticeDirection {
  return (
    value === "hiragana_to_romaji" ||
    value === "katakana_to_romaji" ||
    value === "audio_to_hiragana" ||
    value === "audio_to_katakana" ||
    value === "hiragana_to_katakana" ||
    value === "katakana_to_hiragana"
  );
}
