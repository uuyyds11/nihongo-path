import type {
  ListeningLoopPhase,
  ListeningLoopStage,
  ListeningLoopView,
  ListeningProgressRecord,
} from "@/lib/listening/types";

type LoopStageTransition = {
  nextStage: ListeningLoopStage | null;
  delayMs: number;
};

export interface RetellingSupportPolicy {
  showKeywords: boolean;
  allowKeywordReveal: boolean;
  sampleAfterSubmit: boolean;
}

const hour = 60 * 60 * 1000;
const day = 24 * hour;

// 每个间隔都从当前阶段的实际完成时间开始计算。
// 这样即使学习者逾期回来，也不会一次出现多个已经过期的复习阶段。
const transitions: Record<ListeningLoopStage, LoopStageTransition> = {
  initial: { nextStage: "same_day", delayMs: 4 * hour },
  same_day: { nextStage: "day_1", delayMs: 20 * hour },
  day_1: { nextStage: "day_2", delayMs: day },
  day_2: { nextStage: "day_4", delayMs: 2 * day },
  day_4: { nextStage: "day_7", delayMs: 3 * day },
  day_7: { nextStage: "day_14", delayMs: 7 * day },
  day_14: { nextStage: "day_28", delayMs: 14 * day },
  day_28: { nextStage: null, delayMs: 0 },
};

const initialPhases: ListeningLoopPhase[] = [
  "blind_listening",
  "intensive_listening",
  "shadowing",
  "retelling",
];

const reviewPhases: ListeningLoopPhase[] = [
  "blind_listening",
  "shadowing",
  "retelling",
];

const stageOrder: ListeningLoopStage[] = [
  "initial",
  "same_day",
  "day_1",
  "day_2",
  "day_4",
  "day_7",
  "day_14",
  "day_28",
];

const stageLabels: Record<ListeningLoopStage, string> = {
  initial: "初学",
  same_day: "当天巩固",
  day_1: "D1",
  day_2: "D2",
  day_4: "D4",
  day_7: "D7",
  day_14: "D14",
  day_28: "D28",
};

const phaseLabels: Record<ListeningLoopPhase, string> = {
  blind_listening: "盲听",
  intensive_listening: "逐句精听",
  shadowing: "跟读",
  retelling: "复述",
};

export function phasesForStage(
  stage: ListeningLoopStage,
): ListeningLoopPhase[] {
  return stage === "initial" ? [...initialPhases] : [...reviewPhases];
}

export function nextLoopPhase(
  stage: ListeningLoopStage,
  currentPhase: ListeningLoopPhase,
): ListeningLoopPhase | null {
  const phases = phasesForStage(stage);
  const currentIndex = phases.indexOf(currentPhase);
  if (currentIndex < 0) {
    throw new Error("当前训练步骤不属于本阶段。");
  }
  return phases[currentIndex + 1] ?? null;
}

export function completeLoopStage(
  stage: ListeningLoopStage,
  completedAt: Date,
): { nextStage: ListeningLoopStage | null; nextReviewAt: string | null } {
  const transition = transitions[stage];
  return {
    nextStage: transition.nextStage,
    nextReviewAt: transition.nextStage
      ? new Date(completedAt.getTime() + transition.delayMs).toISOString()
      : null,
  };
}

export function loopStageNumber(stage: ListeningLoopStage): number {
  return stageOrder.indexOf(stage) + 1;
}

export function loopStageLabel(stage: ListeningLoopStage): string {
  return stageLabels[stage];
}

export function loopPhaseLabel(phase: ListeningLoopPhase): string {
  return phaseLabels[phase];
}

export function buildListeningLoopView(
  progress: ListeningProgressRecord,
  now: Date,
): ListeningLoopView {
  return {
    status: progress.loopStatus,
    stage: progress.loopStage,
    phase: progress.loopPhase,
    stageNumber: loopStageNumber(progress.loopStage),
    stageCount: 8,
    isDue:
      progress.loopStatus === "scheduled" &&
      progress.nextLoopReviewAt !== null &&
      progress.nextLoopReviewAt <= now.toISOString(),
    dueAt: progress.nextLoopReviewAt,
  };
}

export function retellingSupportForStage(
  stage: ListeningLoopStage,
): RetellingSupportPolicy {
  if (stage === "initial" || stage === "same_day" || stage === "day_1") {
    return {
      showKeywords: true,
      allowKeywordReveal: true,
      sampleAfterSubmit: false,
    };
  }
  if (stage === "day_2" || stage === "day_4") {
    return {
      showKeywords: false,
      allowKeywordReveal: true,
      sampleAfterSubmit: false,
    };
  }
  return {
    showKeywords: false,
    allowKeywordReveal: false,
    sampleAfterSubmit: true,
  };
}
