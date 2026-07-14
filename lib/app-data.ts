import { allKana, kanaRows } from "@/lib/content/kana";
import { curriculumCourses } from "@/lib/curriculum";
import { queryRows } from "@/lib/db/client";
import { getDb } from "@/lib/db/pool";
import {
  getCurriculumTopicDetail,
  listCurriculumTopicProgress,
} from "@/lib/db/repositories/curriculum-repository";
import {
  countDueMemoryStates,
  listCompletedStudyDates,
} from "@/lib/db/repositories/session-repository";
import { buildDailyPlan } from "@/lib/learning/daily-plan";
import { getPriorityListeningLoop } from "@/lib/listening/loop-service";
import {
  loopPhaseLabel,
  loopStageLabel,
} from "@/lib/listening/loop-schedule";
import { buildCourseUnlockState } from "@/lib/learning/course-unlock";
import {
  getLearningPreference,
  listRouteConfirmations,
} from "@/lib/db/repositories/placement-repository";
import { basicKanaIds, isKanaPhaseComplete, voicedKanaIds } from "@/lib/learning/kana-srs";
import {
  buildEvidenceBackedRoute,
  calculateStudyStreak,
} from "@/lib/learning/route-progress";
import type {
  KanaModeProgressRecord,
  MistakeRecord,
  PronunciationProgressRecord,
} from "@/lib/learning/types";

const localUserId = "local-user";

export interface ReviewViewItem {
  id: string;
  itemId: string;
  label: string;
  mode: string;
  statusLabel: string;
  detail: string;
}

export interface ReviewViewGroup {
  id: string;
  title: string;
  items: ReviewViewItem[];
}

export async function getDashboardData() {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();
  const [
    modeProgress,
    pronunciationProgress,
    routeEvidence,
    learningPath,
    priorityListening,
  ] = await Promise.all([
    queryRows<KanaModeProgressRecord>(
      "SELECT * FROM kana_mode_progress WHERE userId = ?",
      [localUserId]
    ),
    queryRows<PronunciationProgressRecord>(
      "SELECT * FROM pronunciation_progress WHERE userId = ?",
      [localUserId]
    ),
    getDashboardRouteEvidence(now),
    getLearningPathData(),
    getPriorityListeningLoop(),
  ]);
  const pronunciationByItemId = new Map(pronunciationProgress.map((item) => [item.itemId, toPlainPronunciationRecord(item)]));
  const basicDone = isKanaPhaseComplete("basic", modeProgress, pronunciationByItemId);
  const voicedDone = isKanaPhaseComplete("voiced", modeProgress, pronunciationByItemId);
  const phase = basicDone ? "voiced" : "basic";
  const phaseIds = phase === "basic" ? basicKanaIds : voicedKanaIds;
  const dueItemIds = [...new Set(modeProgress.filter((item) => item.nextReviewAt && item.nextReviewAt <= today).map((item) => item.itemId))].slice(0, 10);
  const learnedIds = new Set(modeProgress.map((item) => item.itemId));
  const newItemIds = phaseIds.filter((itemId) => !learnedIds.has(itemId)).slice(0, 5);
  const completedKanaCount = modeProgress.filter((item) => item.mode === "recognition" && item.status === "mastered").length;
  const dueReviewCount = routeEvidence.dueReviewCount;
  const stageCode = basicDone && voicedDone ? "n5" : "kana";

  return {
    plan: buildDailyPlan(
      {
        stageCode,
        completedKanaCount,
        dueReviewCount,
        phase,
        newItemIds,
        dueItemIds,
        priorityListening: priorityListening
          ? {
              knowledgeItemId: priorityListening.track.knowledgeItemId,
              title: priorityListening.track.title,
              stageLabel: loopStageLabel(priorityListening.loop.stage),
              phaseLabel: loopPhaseLabel(priorityListening.loop.phase),
            }
          : undefined,
      },
      today,
    ),
    route: buildEvidenceBackedRoute({
      kanaCompletedCount: completedKanaCount,
      kanaTotalCount: allKana.length,
      kanaComplete: basicDone && voicedDone,
      topics: routeEvidence.topics,
      flexibleAccess: true,
      currentTopicCode:
        routeEvidence.topics.find(
          (topic) => topic.id === learningPath.preference?.currentTopicId,
        )?.code ?? null,
    }),
    streak: calculateStudyStreak(routeEvidence.completedDates, today),
    completedKanaCount,
    totalKanaCount: allKana.length,
    dueReviewCount,
    learningPreference: learningPath.preference,
    pendingConfirmationCount: learningPath.confirmations.filter(
      (item) => item.status === "pending_confirmation",
    ).length,
  };
}

async function getLearningPathData() {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    const [preference, confirmations] = await Promise.all([
      getLearningPreference(connection, localUserId),
      listRouteConfirmations(connection, localUserId),
    ]);
    return { preference: preference ?? null, confirmations };
  } finally {
    connection.release();
  }
}

async function getDashboardRouteEvidence(now: string) {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    const [topics, completedDates, dueReviewCount] = await Promise.all([
      listCurriculumTopicProgress(connection, localUserId),
      listCompletedStudyDates(connection, localUserId),
      countDueMemoryStates(connection, localUserId, now),
    ]);
    return { topics, completedDates, dueReviewCount };
  } finally {
    connection.release();
  }
}

export async function getCurriculumLibraryData() {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    const topics = await listCurriculumTopicProgress(connection, localUserId);
    const preference = await getLearningPreference(connection, localUserId);
    const topicViews = topics.map((topic) => {
      const unlockState: "completed" | "current" | "in_progress" | "available" =
        topic.itemCount > 0 && topic.completedItemCount === topic.itemCount
          ? "completed"
          : preference?.currentTopicId === topic.id
            ? "current"
            : topic.startedItemCount > 0
              ? "in_progress"
              : "available";
      return {
        ...topic,
        unlockState,
      };
    });
    return {
      kanaCount: allKana.length,
      courses: curriculumCourses.map((course) => ({
        ...course,
        topics: topicViews.filter((topic) => topic.courseCode === course.code),
      })),
    };
  } finally {
    connection.release();
  }
}

export async function getCurriculumTopicPageData(topicCode: string) {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    return await getCurriculumTopicDetail(connection, topicCode);
  } finally {
    connection.release();
  }
}

export async function getKanaPageData() {
  const [modeProgress, pronunciationProgress] = await Promise.all([
    queryRows<KanaModeProgressRecord>(
      "SELECT * FROM kana_mode_progress WHERE userId = ?",
      [localUserId]
    ),
    queryRows<PronunciationProgressRecord>(
      "SELECT * FROM pronunciation_progress WHERE userId = ?",
      [localUserId]
    ),
  ]);

  return {
    kanaRows,
    modeProgress: modeProgress.map(toPlainKanaModeRecord),
    pronunciationProgress: pronunciationProgress.map(toPlainPronunciationRecord),
  };
}

export async function getReviewData() {
  const today = new Date().toISOString().slice(0, 10);
  const [modeRows, mistakeRows, pronunciationRows] = await Promise.all([
    queryRows<KanaModeProgressRecord>(
      "SELECT * FROM kana_mode_progress WHERE userId = ? AND (nextReviewAt <= ? OR status != ?) ORDER BY nextReviewAt ASC",
      [localUserId, today, "mastered"]
    ),
    queryRows<MistakeRecord>(
      "SELECT * FROM mistake_records WHERE userId = ? AND active = ? ORDER BY lastWrongAt DESC",
      [localUserId, 1]
    ),
    queryRows<PronunciationProgressRecord>(
      "SELECT * FROM pronunciation_progress WHERE userId = ? AND status = ? ORDER BY lastPracticedAt ASC",
      [localUserId, "needs_practice"]
    ),
  ]);

  const modeItemKeys = new Set(modeRows.map((item) => `${item.itemId}-${item.mode}`));
  const modeItems: ReviewViewItem[] = modeRows.map((item) => ({
    id: `mode-${item.itemId}-${item.mode}`,
    itemId: item.itemId,
    label: item.itemId,
    mode: item.mode,
    statusLabel: modeStatusLabel(item.mode),
    detail: `状态 ${item.status} / 对 ${item.correctCount} / 错 ${item.wrongCount} / 下次 ${item.nextReviewAt ?? "今天"}`,
  }));
  const mistakeItems: ReviewViewItem[] = mistakeRows
    .filter((item) => !modeItemKeys.has(`${item.itemId}-${item.mode}`))
    .map((item) => ({
      id: `mistake-${item.itemId}-${item.mode}-${item.direction}`,
      itemId: item.itemId,
      label: item.itemId,
      mode: item.mode,
      statusLabel: modeStatusLabel(item.mode),
      detail: `错题 ${item.wrongCount} 次 / 最近错误 ${item.lastWrongAt ?? "今天"}`,
    }));
  const pronunciationItems: ReviewViewItem[] = pronunciationRows.map((item) => ({
    id: `pronunciation-${item.itemId}`,
    itemId: item.itemId,
    label: item.itemId,
    mode: "pronunciation",
    statusLabel: "发音不稳",
    detail: `发音：已练 ${item.practiceCount} 次 / 最近 ${item.lastPracticedAt}`,
  }));
  const trainableItems = [...modeItems, ...mistakeItems];
  const groups: ReviewViewGroup[] = [
    { id: "recognition", title: "认读不稳", items: trainableItems.filter((item) => item.mode === "recognition") },
    { id: "listening", title: "听音不稳", items: trainableItems.filter((item) => item.mode === "listening") },
    { id: "kana_pair", title: "平片互认不稳", items: trainableItems.filter((item) => item.mode === "kana_pair") },
    { id: "pronunciation", title: "发音不稳", items: pronunciationItems },
  ].filter((group) => group.items.length > 0);

  return { groups, totalCount: groups.reduce((count, group) => count + group.items.length, 0) };
}

function modeStatusLabel(mode: string) {
  switch (mode) {
    case "recognition":
      return "认读";
    case "listening":
      return "听音";
    case "kana_pair":
      return "平片互认";
    default:
      return mode;
  }
}

function toPlainKanaModeRecord(record: KanaModeProgressRecord): KanaModeProgressRecord {
  return {
    id: record.id,
    userId: record.userId,
    itemId: record.itemId,
    mode: record.mode,
    status: record.status,
    srsLevel: record.srsLevel,
    correctCount: record.correctCount,
    wrongCount: record.wrongCount,
    streak: record.streak,
    lastPracticedAt: record.lastPracticedAt,
    nextReviewAt: record.nextReviewAt,
  };
}

function toPlainPronunciationRecord(record: PronunciationProgressRecord): PronunciationProgressRecord {
  return {
    id: record.id,
    userId: record.userId,
    itemId: record.itemId,
    status: record.status,
    practiceCount: record.practiceCount,
    lastPracticedAt: record.lastPracticedAt,
    lastSelfRating: record.lastSelfRating,
  };
}
