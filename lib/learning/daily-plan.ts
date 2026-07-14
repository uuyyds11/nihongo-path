import type { DailyTask, KanaDailyTask, KanaPhaseCode, StageCode } from "@/lib/learning/types";

export interface BuildDailyPlanInput {
  stageCode: StageCode;
  completedKanaCount: number;
  dueReviewCount: number;
  phase?: KanaPhaseCode;
  newItemIds?: string[];
  dueItemIds?: string[];
  priorityListening?: {
    knowledgeItemId: string;
    title: string;
    stageLabel: string;
    phaseLabel: string;
  };
}

export interface DailyPlanView {
  date: string;
  stageCode: StageCode;
  phase: KanaPhaseCode | Exclude<StageCode, "kana">;
  estimatedMinutes: number;
  tasks: KanaDailyTask[];
}

function task(input: DailyTask & Pick<KanaDailyTask, "mode" | "status" | "targetItemIds">): KanaDailyTask {
  return input;
}

export function buildDailyPlan(
  input: BuildDailyPlanInput,
  date = new Date().toISOString().slice(0, 10),
): DailyPlanView {
  if (input.stageCode !== "kana" || input.completedKanaCount >= 71) {
    const stageCode = input.stageCode === "kana" ? "n5" : input.stageCode;
    const levelLabel = stageCode.toUpperCase();
    return addPriorityListeningTask(input.priorityListening, {
      date,
      stageCode,
      phase: stageCode,
      estimatedMinutes: 32,
      tasks: [
        task({
          id: "review-due",
          title: `复习 ${Math.max(input.dueReviewCount, 3)} 个待巩固项目`,
          description: "先把到期内容和最近薄弱点拉回来，给新练习留出脑力。",
          taskType: "review",
          estimatedMinutes: 5,
          href: "/review",
          mode: "summary",
          status: "pending",
          targetItemIds: input.dueItemIds ?? [],
        }),
        task({
          id: `learn-${stageCode}-input`,
          title: `学习 ${levelLabel} 核心输入`,
          description: "从资料库里处理一组词汇、句型或主题材料。",
          taskType: "learn",
          estimatedMinutes: 7,
          href: "/library",
          mode: "summary",
          status: "pending",
          targetItemIds: [],
        }),
        task({
          id: "reading-lab-transfer",
          title: "阅读转化",
          description: "把一段真实材料拆成可复习的词句。",
          taskType: "practice",
          estimatedMinutes: 6,
          href: "/reading",
          mode: "summary",
          status: "pending",
          targetItemIds: [],
        }),
        task({
          id: "listening-lab-shadowing",
          title: "精听跟读",
          description: "听一段课程音频，完成听写或跟读自评。",
          taskType: "practice",
          estimatedMinutes: 7,
          href: "/listening",
          mode: "summary",
          status: "pending",
          targetItemIds: [],
        }),
        task({
          id: "output-lab-practice",
          title: "输出训练",
          description: "用复述、造句或短写作把输入材料变成自己的表达。",
          taskType: "practice",
          estimatedMinutes: 7,
          href: "/output",
          mode: "summary",
          status: "pending",
          targetItemIds: [],
        }),
      ],
    });
  }

  const phase = input.phase ?? "basic";
  const newItemIds = input.newItemIds?.slice(0, 5) ?? [];
  const dueItemIds = input.dueItemIds ?? [];
  const focusIds = dueItemIds.length > 0 ? dueItemIds : newItemIds;

  return addPriorityListeningTask(input.priorityListening, {
    date,
    stageCode: "kana",
    phase,
    estimatedMinutes: 30,
    tasks: [
      task({
        id: "review-due",
        title: dueItemIds.length > 0 ? `复习 ${dueItemIds.length} 个到期假名` : "检查今日基础状态",
        description: dueItemIds.length > 0
          ? "先处理到期 SRS 和昨日薄弱内容。"
          : "今天没有到期项目，先用新内容热身。",
        taskType: "review",
        estimatedMinutes: 4,
        href: "/review",
        mode: "summary",
        status: "pending",
        targetItemIds: dueItemIds,
      }),
      task({
        id: "recognition-drill",
        title: "认读训练",
        description: "看到假名，选择正确罗马音。",
        taskType: "practice",
        estimatedMinutes: 6,
        href: "/kana?mode=recognition",
        mode: "recognition",
        status: "pending",
        targetItemIds: focusIds,
      }),
      task({
        id: "listening-drill",
        title: "听音辨假名",
        description: "播放读音，选择对应平假名或片假名。",
        taskType: "practice",
        estimatedMinutes: 6,
        href: "/kana?mode=listening",
        mode: "listening",
        status: "pending",
        targetItemIds: focusIds,
      }),
      task({
        id: "kana-pair-drill",
        title: "平片互认",
        description: "把平假名和片假名配对。",
        taskType: "practice",
        estimatedMinutes: 6,
        href: "/kana?mode=kana_pair",
        mode: "kana_pair",
        status: "pending",
        targetItemIds: focusIds,
      }),
      task({
        id: "pronunciation-drill",
        title: "发音跟读",
        description: "播放标准音、录音回放，并标记是否读稳。",
        taskType: "practice",
        estimatedMinutes: 6,
        href: "/kana?mode=pronunciation",
        mode: "pronunciation",
        status: "pending",
        targetItemIds: focusIds,
      }),
      task({
        id: "daily-quiz",
        title: "今日小测",
        description: "混合检查今天的新内容和薄弱项。正确率目标不低于 85%。",
        taskType: "quiz",
        estimatedMinutes: 5,
        href: "/today",
        mode: "summary",
        status: "pending",
        targetItemIds: focusIds,
      }),
    ],
  });
}

function addPriorityListeningTask(
  priority: BuildDailyPlanInput["priorityListening"],
  plan: DailyPlanView,
): DailyPlanView {
  if (!priority) return plan;
  const priorityTask = task({
    id: `listening-loop-${priority.knowledgeItemId}`,
    title: `继续 ${priority.title}`,
    description: `${priority.stageLabel} · ${priority.phaseLabel}`,
    taskType: "practice",
    estimatedMinutes: 8,
    href: `/listening/${priority.knowledgeItemId}`,
    mode: "summary",
    status: "pending",
    targetItemIds: [priority.knowledgeItemId],
  });
  return {
    ...plan,
    estimatedMinutes: plan.estimatedMinutes + priorityTask.estimatedMinutes,
    tasks: [priorityTask, ...plan.tasks],
  };
}
