import type { DailyTask, KanaDailyTask, KanaPhaseCode, StageCode } from "@/lib/learning/types";

export interface BuildDailyPlanInput {
  stageCode: StageCode;
  completedKanaCount: number;
  dueReviewCount: number;
  phase?: KanaPhaseCode;
  newItemIds?: string[];
  dueItemIds?: string[];
}

export interface DailyPlanView {
  date: string;
  stageCode: StageCode;
  phase: KanaPhaseCode | "n5";
  estimatedMinutes: number;
  tasks: KanaDailyTask[];
}

function task(input: DailyTask & Pick<KanaDailyTask, "mode" | "status" | "targetItemIds">): KanaDailyTask {
  return input;
}

export function buildDailyPlan(input: BuildDailyPlanInput, date = new Date().toISOString().slice(0, 10)): DailyPlanView {
  if (input.stageCode === "n5" || input.completedKanaCount >= 71) {
    return {
      date,
      stageCode: "n5",
      phase: "n5",
      estimatedMinutes: 26,
      tasks: [
        task({ id: "review-due", title: `复习 ${Math.max(input.dueReviewCount, 3)} 个待巩固项目`, description: "回顾薄弱的假名和最近答错的内容。", taskType: "review", estimatedMinutes: 5, href: "/review", mode: "summary", status: "pending", targetItemIds: input.dueItemIds ?? [] }),
        task({ id: "learn-n5-vocab", title: "学习 N5 高频词汇", description: "掌握 10 个初级高频词。", taskType: "learn", estimatedMinutes: 8, href: "/library", mode: "summary", status: "pending", targetItemIds: [] }),
        task({ id: "practice-n5-grammar", title: "练习 1 个 N5 语法点", description: "阅读一个句型，并用短例句理解它。", taskType: "practice", estimatedMinutes: 8, href: "/library", mode: "summary", status: "pending", targetItemIds: [] }),
        task({ id: "quiz-n5", title: "完成 N5 小测", description: "用 5 道题检查今天的学习内容。", taskType: "quiz", estimatedMinutes: 5, href: "/today", mode: "summary", status: "pending", targetItemIds: [] }),
      ],
    };
  }

  const phase = input.phase ?? "basic";
  const newItemIds = input.newItemIds?.slice(0, 5) ?? [];
  const dueItemIds = input.dueItemIds ?? [];
  const focusIds = dueItemIds.length > 0 ? dueItemIds : newItemIds;

  return {
    date,
    stageCode: "kana",
    phase,
    estimatedMinutes: 30,
    tasks: [
      task({ id: "review-due", title: dueItemIds.length > 0 ? `复习 ${dueItemIds.length} 个到期假名` : "检查今日基础状态", description: dueItemIds.length > 0 ? "先处理到期 SRS 和昨日薄弱内容。" : "今天没有到期项目，先用新内容热身。", taskType: "review", estimatedMinutes: 4, href: "/review", mode: "summary", status: "pending", targetItemIds: dueItemIds }),
      task({ id: "recognition-drill", title: "认读训练", description: "看到假名，选择正确罗马音。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=recognition", mode: "recognition", status: "pending", targetItemIds: focusIds }),
      task({ id: "listening-drill", title: "听音辨假名", description: "播放读音，选择对应平假名或片假名。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=listening", mode: "listening", status: "pending", targetItemIds: focusIds }),
      task({ id: "kana-pair-drill", title: "平片互认", description: "把平假名和片假名配对。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=kana_pair", mode: "kana_pair", status: "pending", targetItemIds: focusIds }),
      task({ id: "pronunciation-drill", title: "发音跟读", description: "播放标准音、录音回放，并标记是否读稳。", taskType: "practice", estimatedMinutes: 6, href: "/kana?mode=pronunciation", mode: "pronunciation", status: "pending", targetItemIds: focusIds }),
      task({ id: "daily-quiz", title: "今日小测", description: "混合检查今天的新内容和薄弱项。正确率目标不低于 85%。", taskType: "quiz", estimatedMinutes: 5, href: "/today", mode: "summary", status: "pending", targetItemIds: focusIds }),
    ],
  };
}
