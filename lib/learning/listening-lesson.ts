export const listeningLessonStages = [
  "blind_listen",
  "intensive_listen",
  "shadowing",
  "retell",
  "completed",
] as const;

export type ListeningLessonStage = (typeof listeningLessonStages)[number];

export interface ListeningLessonProgress {
  userId: string;
  knowledgeItemId: string;
  currentStage: ListeningLessonStage;
  currentPhraseIndex: number;
  stageState: ListeningLessonStageState;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface ListeningLessonStageState {
  blindAudioCompleted?: boolean;
  intensivePhraseIds?: string[];
  shadowedPhraseIds?: string[];
  originalRevealed?: boolean;
  retellingCompleted?: boolean;
  bypassedAudioIds?: string[];
}

export type ListeningLessonAction =
  | {
      type: "audio_completed";
      stage: ListeningLessonStage;
      audioId: string;
    }
  | {
      type: "audio_bypassed";
      stage: ListeningLessonStage;
      audioId: string;
      playbackError: boolean;
    }
  | {
      type: "phrase_selected";
      stage: ListeningLessonStage;
      phraseId: string;
    }
  | {
      type: "phrase_shadowed";
      stage: ListeningLessonStage;
      phraseId: string;
    }
  | {
      type: "original_revealed";
      stage: ListeningLessonStage;
    }
  | {
      type: "retelling_completed";
      stage: ListeningLessonStage;
    };

const supportedKnowledgeItemIds = new Set([
  "speaking-self-introduction",
  "speaking-time-answer",
  "speaking-family-routine",
]);

export function createListeningLessonProgress(input: {
  userId: string;
  knowledgeItemId: string;
  now: string;
}): ListeningLessonProgress {
  if (!supportedKnowledgeItemIds.has(input.knowledgeItemId)) {
    throw new Error("Unsupported listening lesson.");
  }

  return {
    userId: input.userId,
    knowledgeItemId: input.knowledgeItemId,
    currentStage: "blind_listen",
    currentPhraseIndex: 0,
    stageState: {},
    startedAt: input.now,
    updatedAt: input.now,
    completedAt: null,
  };
}

function unique(values: string[] | undefined, value: string): string[] {
  return [...new Set([...(values ?? []), value])];
}

function getLessonDefinition(knowledgeItemId: string) {
  const coach = getPronunciationCoach(knowledgeItemId);
  if (!supportedKnowledgeItemIds.has(knowledgeItemId) || !coach) {
    throw new Error("Unsupported listening lesson.");
  }
  return coach;
}

function getPhraseIndex(knowledgeItemId: string, phraseId: string): number {
  const index = getLessonDefinition(knowledgeItemId).phrases.findIndex(
    (phrase) => phrase.id === phraseId,
  );
  if (index < 0) throw new Error("Invalid listening lesson phrase.");
  return index;
}

function assertAudioId(progress: ListeningLessonProgress, audioId: string): void {
  const coach = getLessonDefinition(progress.knowledgeItemId);
  const valid =
    progress.currentStage === "blind_listen"
      ? audioId === coach.normalAudioKey
      : progress.currentStage === "intensive_listen"
        ? coach.phrases.some((phrase) => phrase.id === audioId)
        : false;
  if (!valid) throw new Error("Invalid listening lesson audio.");
}

export function applyListeningLessonAction(
  progress: ListeningLessonProgress,
  action: ListeningLessonAction,
  now: string,
): ListeningLessonProgress {
  if (progress.currentStage === "completed") return progress;
  if (action.stage !== progress.currentStage) {
    throw new Error("Stale listening lesson action.");
  }

  const next: ListeningLessonProgress = {
    ...progress,
    stageState: { ...progress.stageState },
    updatedAt: now,
  };

  switch (action.type) {
    case "audio_completed":
      assertAudioId(progress, action.audioId);
      if (progress.currentStage === "blind_listen") {
        next.stageState.blindAudioCompleted = true;
      } else {
        next.stageState.intensivePhraseIds = unique(
          next.stageState.intensivePhraseIds,
          action.audioId,
        );
      }
      return next;
    case "audio_bypassed":
      if (!action.playbackError) throw new Error("Playback error evidence is required.");
      assertAudioId(progress, action.audioId);
      next.stageState.bypassedAudioIds = unique(
        next.stageState.bypassedAudioIds,
        action.audioId,
      );
      return next;
    case "phrase_selected":
      if (progress.currentStage !== "intensive_listen" && progress.currentStage !== "shadowing") {
        throw new Error("Invalid listening lesson action.");
      }
      next.currentPhraseIndex = getPhraseIndex(progress.knowledgeItemId, action.phraseId);
      return next;
    case "phrase_shadowed":
      if (progress.currentStage !== "shadowing") {
        throw new Error("Invalid listening lesson action.");
      }
      getPhraseIndex(progress.knowledgeItemId, action.phraseId);
      next.stageState.shadowedPhraseIds = unique(
        next.stageState.shadowedPhraseIds,
        action.phraseId,
      );
      return next;
    case "original_revealed":
      if (progress.currentStage !== "retell") {
        throw new Error("Invalid listening lesson action.");
      }
      next.stageState.originalRevealed = true;
      return next;
    case "retelling_completed":
      if (progress.currentStage !== "retell") {
        throw new Error("Invalid listening lesson action.");
      }
      next.stageState.retellingCompleted = true;
      return next;
  }
}

function hasAll(expected: string[], completed: string[] | undefined): boolean {
  const completedSet = new Set(completed ?? []);
  return expected.every((value) => completedSet.has(value));
}

function canCompleteStage(progress: ListeningLessonProgress): boolean {
  const coach = getLessonDefinition(progress.knowledgeItemId);
  const phraseIds = coach.phrases.map((phrase) => phrase.id);
  const bypassed = progress.stageState.bypassedAudioIds ?? [];

  switch (progress.currentStage) {
    case "blind_listen":
      return Boolean(
        progress.stageState.blindAudioCompleted || bypassed.includes(coach.normalAudioKey),
      );
    case "intensive_listen":
      return hasAll(phraseIds, [
        ...(progress.stageState.intensivePhraseIds ?? []),
        ...bypassed,
      ]);
    case "shadowing":
      return hasAll(phraseIds, progress.stageState.shadowedPhraseIds);
    case "retell":
      return progress.stageState.retellingCompleted === true;
    case "completed":
      return true;
  }
}

export function completeListeningLessonStage(
  progress: ListeningLessonProgress,
  expectedStage: ListeningLessonStage,
  now: string,
): ListeningLessonProgress {
  if (progress.currentStage === "completed") return progress;
  if (expectedStage !== progress.currentStage) {
    throw new Error("Stale listening lesson stage.");
  }
  if (!canCompleteStage(progress)) {
    throw new Error("Listening stage is incomplete.");
  }

  const currentIndex = listeningLessonStages.indexOf(progress.currentStage);
  const currentStage = listeningLessonStages[currentIndex + 1];
  return {
    ...progress,
    currentStage,
    currentPhraseIndex: 0,
    updatedAt: now,
    completedAt: currentStage === "completed" ? now : null,
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function decodeListeningLessonStageState(value: unknown): ListeningLessonStageState {
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value) as unknown;
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

  const state = parsed as Record<string, unknown>;
  const valid =
    (state.blindAudioCompleted === undefined || typeof state.blindAudioCompleted === "boolean") &&
    (state.intensivePhraseIds === undefined || isStringArray(state.intensivePhraseIds)) &&
    (state.shadowedPhraseIds === undefined || isStringArray(state.shadowedPhraseIds)) &&
    (state.originalRevealed === undefined || typeof state.originalRevealed === "boolean") &&
    (state.retellingCompleted === undefined || typeof state.retellingCompleted === "boolean") &&
    (state.bypassedAudioIds === undefined || isStringArray(state.bypassedAudioIds));

  return valid ? (state as ListeningLessonStageState) : {};
}
import { getPronunciationCoach } from "@/lib/curriculum/pronunciation-coach";
