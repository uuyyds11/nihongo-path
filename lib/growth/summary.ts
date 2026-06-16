import type {
  GrowthAction,
  GrowthDayActivity,
  GrowthReport,
  GrowthReportInput,
  GrowthSkill,
  GrowthSkillSummary,
  GrowthStatus,
  GrowthWeakPoint,
} from "@/lib/growth/types";

const skillLabels: Record<GrowthSkill, string> = {
  review: "复习记忆",
  reading: "阅读积累",
  listening: "听力理解",
  output: "输出表达",
  pronunciation: "发音跟读",
};

const skillHrefs: Record<GrowthSkill, string> = {
  review: "/review",
  reading: "/reading",
  listening: "/listening",
  output: "/output",
  pronunciation: "/kana?mode=pronunciation",
};

export function buildGrowthReport(
  input: GrowthReportInput,
  now = new Date(),
): GrowthReport {
  const today = isoDate(now);
  const dates = lastSevenDates(today);
  const weekStart = dates[0] ?? today;
  const weekEnd = dates[dates.length - 1] ?? today;
  const completedDateSet = new Set(input.completedStudyDates);
  const recentAnswers = input.answerEvents.filter((event) =>
    isWithinDates(event.occurredAt, dates),
  );
  const recentListening = input.listeningProgress.filter((item) =>
    item.lastPracticedAt ? isWithinDates(item.lastPracticedAt, dates) : false,
  );
  const recentOutput = input.outputProgress.filter((item) =>
    item.lastPracticedAt ? isWithinDates(item.lastPracticedAt, dates) : false,
  );
  const readingTouched =
    input.reading.recentSavedItemCount > 0 ||
    (input.reading.lastReadAt ? isWithinDates(input.reading.lastReadAt, dates) : false);
  const pronunciationTouched =
    input.pronunciation.practicedCount > 0 &&
    (input.pronunciation.lastPracticedAt
      ? isWithinDates(input.pronunciation.lastPracticedAt, dates)
      : true);

  const skillEvidence: Record<GrowthSkill, number> = {
    review: recentAnswers.length,
    reading: input.reading.recentSavedItemCount,
    listening: recentListening.reduce(
      (count, item) =>
        count +
        item.playCount +
        item.slowPlayCount +
        item.dictationAttemptCount +
        item.shadowingAttemptCount,
      0,
    ),
    output: recentOutput.reduce(
      (count, item) => count + item.practiceCount + item.completionCount,
      0,
    ),
    pronunciation: input.pronunciation.practicedCount,
  };

  const touchedSkills = new Set<GrowthSkill>();
  if (skillEvidence.review > 0) touchedSkills.add("review");
  if (readingTouched) touchedSkills.add("reading");
  if (skillEvidence.listening > 0) touchedSkills.add("listening");
  if (skillEvidence.output > 0) touchedSkills.add("output");
  if (pronunciationTouched) touchedSkills.add("pronunciation");

  const activity = buildActivity({
    dates,
    completedDateSet,
    recentAnswers,
    recentListening,
    recentOutput,
    reading: input.reading,
    pronunciation: input.pronunciation,
  });
  const skillBalance = buildSkillBalance(input, skillEvidence);
  const weakPoints = buildWeakPoints(input);
  const nextActions = buildNextActions(input, weakPoints, touchedSkills);
  const completedDays = dates.filter((date) => completedDateSet.has(date)).length;

  return {
    generatedAt: now.toISOString(),
    weekStart,
    weekEnd,
    overview: {
      completedDays,
      studyStreak: calculateStreak(input.completedStudyDates, today),
      dueReviewCount: input.dueReviewCount,
      touchedSkillCount: touchedSkills.size,
      totalPracticeEvidence: Object.values(skillEvidence).reduce(
        (total, count) => total + count,
        0,
      ),
    },
    nextActions,
    skillBalance,
    activity,
    weakPoints,
    statusDraft: buildStatusDraft({
      completedDays,
      touchedSkills,
      dueReviewCount: input.dueReviewCount,
      weakPoints,
    }),
  };
}

function buildActivity(input: {
  dates: string[];
  completedDateSet: Set<string>;
  recentAnswers: GrowthReportInput["answerEvents"];
  recentListening: GrowthReportInput["listeningProgress"];
  recentOutput: GrowthReportInput["outputProgress"];
  reading: GrowthReportInput["reading"];
  pronunciation: GrowthReportInput["pronunciation"];
}): GrowthDayActivity[] {
  return input.dates.map((date) => {
    const skills = new Set<GrowthSkill>();
    let evidenceCount = 0;

    const answerCount = input.recentAnswers.filter(
      (event) => isoDate(new Date(event.occurredAt)) === date,
    ).length;
    if (answerCount > 0) {
      skills.add("review");
      evidenceCount += answerCount;
    }

    const listeningCount = input.recentListening.filter(
      (item) => item.lastPracticedAt && isoDate(new Date(item.lastPracticedAt)) === date,
    ).length;
    if (listeningCount > 0) {
      skills.add("listening");
      evidenceCount += listeningCount;
    }

    const outputCount = input.recentOutput.filter(
      (item) => item.lastPracticedAt && isoDate(new Date(item.lastPracticedAt)) === date,
    ).length;
    if (outputCount > 0) {
      skills.add("output");
      evidenceCount += outputCount;
    }

    if (input.reading.lastReadAt && isoDate(new Date(input.reading.lastReadAt)) === date) {
      skills.add("reading");
      evidenceCount += Math.max(1, input.reading.recentSavedItemCount);
    }

    if (
      input.pronunciation.lastPracticedAt &&
      isoDate(new Date(input.pronunciation.lastPracticedAt)) === date
    ) {
      skills.add("pronunciation");
      evidenceCount += Math.max(1, input.pronunciation.practicedCount);
    }

    return {
      date,
      label: formatDayLabel(date),
      completed: input.completedDateSet.has(date),
      skills: [...skills],
      evidenceCount,
    };
  });
}

function buildSkillBalance(
  input: GrowthReportInput,
  evidence: Record<GrowthSkill, number>,
): GrowthSkillSummary[] {
  const correctCount = input.answerEvents.filter((event) => event.isCorrect).length;
  const answerRate =
    input.answerEvents.length === 0
      ? null
      : Math.round((correctCount / input.answerEvents.length) * 100);
  const lowDictationCount = input.listeningProgress.filter(
    (item) => item.dictationAttemptCount > 0 && item.dictationBestScore < 70,
  ).length;
  const unfinishedOutputCount = input.outputProgress.filter(
    (item) => item.practiceCount > 0 && item.status !== "steady",
  ).length;

  return [
    skillSummary({
      skill: "review",
      evidenceCount: evidence.review,
      status: input.dueReviewCount > 10 ? "attention" : evidence.review > 0 ? "steady" : "empty",
      detail:
        answerRate === null
          ? `当前有 ${input.dueReviewCount} 个待复习项目。`
          : `本周复习 ${input.answerEvents.length} 次，正确率约 ${answerRate}%。`,
      suggestion:
        input.dueReviewCount > 0
          ? "先清理到期复习，避免薄弱内容越堆越多。"
          : "复习压力不高，可以把时间让给输入和输出训练。",
    }),
    skillSummary({
      skill: "reading",
      evidenceCount: evidence.reading,
      status:
        input.reading.documentCount === 0
          ? "empty"
          : input.reading.recentSavedItemCount > 0
            ? "steady"
            : "attention",
      detail: `已建立 ${input.reading.documentCount} 篇阅读材料，收藏 ${input.reading.savedItemCount} 个词句。`,
      suggestion:
        input.reading.recentSavedItemCount > 0
          ? "继续把阅读里卡住的词句转成复习材料。"
          : "本周阅读证据偏少，建议补一篇短文并收藏生词。",
    }),
    skillSummary({
      skill: "listening",
      evidenceCount: evidence.listening,
      status:
        evidence.listening === 0
          ? "empty"
          : lowDictationCount > 0
            ? "attention"
            : "steady",
      detail: `本周听力动作 ${evidence.listening} 次，低分听写 ${lowDictationCount} 条。`,
      suggestion:
        lowDictationCount > 0
          ? "优先做慢速听写，再跟读一遍同一段材料。"
          : "听力节奏还可以，可以增加影子跟读来巩固语感。",
    }),
    skillSummary({
      skill: "output",
      evidenceCount: evidence.output,
      status:
        evidence.output === 0
          ? "empty"
          : unfinishedOutputCount > 0
            ? "attention"
            : "steady",
      detail: `本周输出动作 ${evidence.output} 次，未稳定任务 ${unfinishedOutputCount} 个。`,
      suggestion:
        unfinishedOutputCount > 0
          ? "挑一个未稳定输出题，先说短句，再看范例补表达。"
          : "输出训练有推进，可以继续做复述或微写作。",
    }),
    skillSummary({
      skill: "pronunciation",
      evidenceCount: evidence.pronunciation,
      status:
        input.pronunciation.needsPracticeCount > 0
          ? "attention"
          : evidence.pronunciation > 0
            ? "steady"
            : "empty",
      detail: `已练发音 ${input.pronunciation.practicedCount} 项，仍需加强 ${input.pronunciation.needsPracticeCount} 项。`,
      suggestion:
        input.pronunciation.needsPracticeCount > 0
          ? "每天用少量假名慢速跟读，先把嘴型和节拍找回来。"
          : "发音弱项不明显，可以保持短频率练习。",
    }),
  ];
}

function skillSummary(input: {
  skill: GrowthSkill;
  evidenceCount: number;
  status: GrowthStatus;
  detail: string;
  suggestion: string;
}): GrowthSkillSummary {
  return {
    ...input,
    label: skillLabels[input.skill],
    href: skillHrefs[input.skill],
  };
}

function buildWeakPoints(input: GrowthReportInput): GrowthWeakPoint[] {
  const weakPoints: GrowthWeakPoint[] = [];

  if (input.dueReviewCount > 0) {
    weakPoints.push({
      id: "due-review",
      skill: "review",
      label: "到期复习积压",
      reason: `当前有 ${input.dueReviewCount} 个项目需要复习。`,
      href: "/review",
      severity: input.dueReviewCount > 10 ? "high" : "medium",
      score: 100 + input.dueReviewCount,
    });
  }

  for (const item of input.listeningProgress) {
    if (item.dictationAttemptCount > 0 && item.dictationBestScore < 70) {
      weakPoints.push({
        id: `listening-dictation-${item.knowledgeItemId}`,
        skill: "listening",
        label: "听写准确度偏低",
        reason: `${item.knowledgeItemId} 最高听写分 ${item.dictationBestScore}，建议慢速重听。`,
        href: `/listening/${item.knowledgeItemId}`,
        severity: item.dictationBestScore < 50 ? "high" : "medium",
        score: 90 - item.dictationBestScore,
      });
    }

    if (item.playCount > 0 && item.shadowingStatus !== "steady") {
      weakPoints.push({
        id: `listening-shadowing-${item.knowledgeItemId}`,
        skill: "pronunciation",
        label: "跟读还不顺",
        reason: `${item.knowledgeItemId} 已听过，但跟读状态还没有稳定。`,
        href: `/listening/${item.knowledgeItemId}`,
        severity: "medium",
        score: 50 + item.playCount,
      });
    }
  }

  for (const item of input.outputProgress) {
    if (item.practiceCount > 0 && item.status !== "steady") {
      weakPoints.push({
        id: `output-${item.taskId}`,
        skill: "output",
        label: "输出表达未稳定",
        reason: `${item.level.toUpperCase()} ${item.taskType} 已练 ${item.practiceCount} 次，仍建议复练。`,
        href: `/output/${item.taskId}`,
        severity: item.lastSelfRating === "needs_practice" ? "high" : "medium",
        score: item.lastSelfRating === "needs_practice" ? 95 : 60 + item.practiceCount,
      });
    }
  }

  if (input.reading.documentCount === 0 || input.reading.recentSavedItemCount === 0) {
    weakPoints.push({
      id: "reading-light",
      skill: "reading",
      label: "阅读输入偏少",
      reason:
        input.reading.documentCount === 0
          ? "还没有建立个人阅读材料。"
          : "本周还没有从阅读里沉淀新词句。",
      href: "/reading",
      severity: "low",
      score: 25,
    });
  }

  if (input.pronunciation.needsPracticeCount > 0) {
    weakPoints.push({
      id: "pronunciation-needs-practice",
      skill: "pronunciation",
      label: "发音需要回炉",
      reason: `${input.pronunciation.needsPracticeCount} 个发音项目标记为需要练习。`,
      href: "/kana?mode=pronunciation",
      severity: "medium",
      score: 55 + input.pronunciation.needsPracticeCount,
    });
  }

  return weakPoints
    .sort((left, right) => right.score - left.score)
    .slice(0, 6);
}

function buildNextActions(
  input: GrowthReportInput,
  weakPoints: GrowthWeakPoint[],
  touchedSkills: Set<GrowthSkill>,
): GrowthAction[] {
  const actions: GrowthAction[] = [];

  for (const weakPoint of weakPoints.slice(0, 2)) {
    actions.push({
      id: `weak-${weakPoint.id}`,
      label: actionLabel(weakPoint.skill),
      description: weakPoint.reason,
      href: weakPoint.href,
      priority: weakPoint.severity === "high" ? "high" : "medium",
    });
  }

  if (input.dueReviewCount === 0 && touchedSkills.size < 3) {
    actions.push({
      id: "broaden-skills",
      label: "补齐训练面",
      description: "本周触达的能力还不多，建议从听力或输出中补一项。",
      href: touchedSkills.has("listening") ? "/output" : "/listening",
      priority: "medium",
    });
  }

  actions.push({
    id: "today",
    label: "继续今日学习",
    description: "按系统安排完成今天的复习和新内容。",
    href: "/today",
    priority: actions.length === 0 ? "high" : "low",
  });

  return dedupeActions(actions).slice(0, 3);
}

function actionLabel(skill: GrowthSkill): string {
  switch (skill) {
    case "review":
      return "先清理复习";
    case "reading":
      return "补一篇阅读";
    case "listening":
      return "重练听力";
    case "output":
      return "复练输出";
    case "pronunciation":
      return "慢速跟读";
  }
}

function buildStatusDraft(input: {
  completedDays: number;
  touchedSkills: Set<GrowthSkill>;
  dueReviewCount: number;
  weakPoints: GrowthWeakPoint[];
}): string {
  const skills =
    input.touchedSkills.size === 0
      ? "还没有形成稳定训练记录"
      : [...input.touchedSkills].map((skill) => skillLabels[skill]).join("、");
  const focus =
    input.weakPoints[0]?.label ??
    (input.dueReviewCount > 0 ? "清理到期复习" : "保持每日学习节奏");

  return `本周我完成了 ${input.completedDays} 天学习，主要触达了${skills}。当前待复习 ${input.dueReviewCount} 项，下一步重点是${focus}。`;
}

function dedupeActions(actions: GrowthAction[]): GrowthAction[] {
  const seen = new Set<string>();
  return actions.filter((action) => {
    if (seen.has(action.href)) return false;
    seen.add(action.href);
    return true;
  });
}

function calculateStreak(completedDates: string[], today: string): number {
  const dates = new Set(completedDates);
  let streak = 0;
  let cursor = new Date(`${today}T00:00:00.000Z`);

  while (dates.has(isoDate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function lastSevenDates(today: string): string[] {
  const end = new Date(`${today}T00:00:00.000Z`);
  return Array.from({ length: 7 }, (_, index) => isoDate(addDays(end, index - 6)));
}

function isWithinDates(value: string, dates: string[]): boolean {
  return dates.includes(isoDate(new Date(value)));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)}`;
}
