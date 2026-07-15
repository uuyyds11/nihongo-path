import type { DailyGoalMinutes, SessionSummaryRecord } from "@/lib/learning/core-types";

export type SessionClosureTone = "light" | "review_first" | "steady";

export interface SessionClosureAction {
  label: string;
  href: string;
  variant: "primary" | "secondary";
}

export interface SessionClosureViewModel {
  tone: SessionClosureTone;
  modeLabel: string;
  headline: string;
  coachNote: string;
  accuracy: number;
  weakPointLabel: string;
  nextStepTitle: string;
  nextStepDetail: string;
  primaryAction: SessionClosureAction;
  secondaryActions: SessionClosureAction[];
}

const secondaryActions: SessionClosureAction[] = [
  { label: "查看复习", href: "/review", variant: "secondary" },
  { label: "听力实验室", href: "/listening", variant: "secondary" },
];

export function buildSessionClosure(
  summary: SessionSummaryRecord,
  targetMinutes: DailyGoalMinutes,
): SessionClosureViewModel {
  const accuracy =
    summary.completedTaskCount > 0
      ? Math.round((summary.correctCount / summary.completedTaskCount) * 100)
      : 0;
  const isLight = targetMinutes === 10;
  const hasWeakPoints = summary.weakItemIds.length > 0 || summary.incorrectCount > 0;

  if (summary.completedTaskCount === 0) {
    return {
      tone: "light",
      modeLabel: "轻量保持",
      headline: "今天先保持打开学习的习惯。",
      coachNote: "没有形成有效答题记录，先不评价正确率。明天从当前队列继续就好。",
      accuracy,
      weakPointLabel: "暂无有效薄弱项",
      nextStepTitle: "下一步",
      nextStepDetail: "回到仪表盘，等下一轮学习重新生成任务。",
      primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
      secondaryActions,
    };
  }

  if (isLight) {
    return {
      tone: "light",
      modeLabel: "轻量保持",
      headline: "今天保持住了，先让大脑休息一下。",
      coachNote: summary.nextAction,
      accuracy,
      weakPointLabel: hasWeakPoints
        ? `${summary.weakItemIds.length} 个薄弱项需要回看`
        : "这一轮没有新增薄弱项",
      nextStepTitle: "今天的建议",
      nextStepDetail: hasWeakPoints
        ? "保留复习队列，下一轮先处理薄弱项。"
        : "轻量日不用追加任务，保持连续性就是完成。",
      primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
      secondaryActions,
    };
  }

  if (accuracy < 70 || hasWeakPoints) {
    return {
      tone: "review_first",
      modeLabel: "标准学习",
      headline: "先稳住薄弱项，再继续推进。",
      coachNote: summary.nextAction,
      accuracy,
      weakPointLabel: hasWeakPoints
        ? `${summary.weakItemIds.length} 个薄弱项已进入后续复习`
        : "本轮正确率偏低",
      nextStepTitle: "下一步优先",
      nextStepDetail: "先进入复习，把刚才不稳的内容用另一种形式再过一遍。",
      primaryAction: { label: "查看复习", href: "/review", variant: "primary" },
      secondaryActions: [
        { label: "返回仪表盘", href: "/", variant: "secondary" },
        { label: "听力实验室", href: "/listening", variant: "secondary" },
      ],
    };
  }

  return {
    tone: "steady",
    modeLabel: "标准学习",
    headline: "这一轮很稳，可以继续往前走。",
    coachNote: summary.nextAction,
    accuracy,
    weakPointLabel: "这一轮没有新增薄弱项",
    nextStepTitle: "下一步推荐",
    nextStepDetail: "可以回到仪表盘继续今日路线，或者切到听力实验室做一轮输入强化。",
    primaryAction: { label: "返回仪表盘", href: "/", variant: "primary" },
    secondaryActions,
  };
}
