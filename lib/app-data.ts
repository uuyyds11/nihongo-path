import { allKana, kanaRows } from "@/lib/content/kana";
import { queryRows } from "@/lib/db/client";
import { getDb } from "@/lib/db/pool";
import {
  getCurriculumTopicDetail,
  listCurriculumTopics,
} from "@/lib/db/repositories/curriculum-repository";
import { buildDailyPlan } from "@/lib/learning/daily-plan";
import { basicKanaIds, isKanaPhaseComplete, voicedKanaIds } from "@/lib/learning/kana-srs";
import type {
  KanaModeProgressRecord,
  LearningStage,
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

export function getRouteStages(): LearningStage[] {
  return [
    { code: "kana", title: "五十音", description: "平假名与片假名基础", orderIndex: 1 },
    { code: "n5", title: "N5", description: "入门词汇、语法和简单句", orderIndex: 2 },
    { code: "n4", title: "N4", description: "核心语法和日常阅读", orderIndex: 3 },
    { code: "n3", title: "N3", description: "中级阅读和听力基础", orderIndex: 4 },
    { code: "n2", title: "N2", description: "高级理解与考试练习", orderIndex: 5 },
    { code: "n1", title: "N1", description: "高阶阅读、语感和考试准备", orderIndex: 6 },
  ];
}

export async function getDashboardData() {
  const today = new Date().toISOString().slice(0, 10);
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
  const pronunciationByItemId = new Map(pronunciationProgress.map((item) => [item.itemId, toPlainPronunciationRecord(item)]));
  const basicDone = isKanaPhaseComplete("basic", modeProgress, pronunciationByItemId);
  const voicedDone = isKanaPhaseComplete("voiced", modeProgress, pronunciationByItemId);
  const phase = basicDone ? "voiced" : "basic";
  const phaseIds = phase === "basic" ? basicKanaIds : voicedKanaIds;
  const dueItemIds = [...new Set(modeProgress.filter((item) => item.nextReviewAt && item.nextReviewAt <= today).map((item) => item.itemId))].slice(0, 10);
  const learnedIds = new Set(modeProgress.map((item) => item.itemId));
  const newItemIds = phaseIds.filter((itemId) => !learnedIds.has(itemId)).slice(0, 5);
  const completedKanaCount = modeProgress.filter((item) => item.mode === "recognition" && item.status === "mastered").length;
  const dueReviewCount = dueItemIds.length;
  const stageCode = basicDone && voicedDone ? "n5" : "kana";

  return {
    plan: buildDailyPlan({ stageCode, completedKanaCount, dueReviewCount, phase, newItemIds, dueItemIds }, today),
    route: getRouteStages(),
    streak: 1,
    completedKanaCount,
    totalKanaCount: allKana.length,
    dueReviewCount,
  };
}

export async function getCurriculumLibraryData() {
  const db = await getDb();
  const connection = await db.getConnection();
  try {
    return {
      kanaCount: allKana.length,
      topics: await listCurriculumTopics(connection),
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
