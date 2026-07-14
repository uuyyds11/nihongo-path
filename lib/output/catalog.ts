import { allCurriculum } from "@/lib/curriculum";
import type { CurriculumCourseCode } from "@/lib/curriculum/types";
import type { KnowledgeItemRecord } from "@/lib/learning/core-types";
import type { OutputTask } from "@/lib/output/types";

const levelOrder: Record<CurriculumCourseCode, number> = {
  n5: 1,
  n4: 2,
  n3: 3,
  n2: 4,
  n1: 5,
};

export function buildOutputCatalog(): OutputTask[] {
  return allCurriculum
    .flatMap((definition) => {
      const level = definition.topic.courseId.replace(
        "course-",
        "",
      ) as CurriculumCourseCode;
      const activeItems = definition.knowledgeItems.filter((item) => item.active);
      const speakingItem = activeItems.find((item) => item.kind === "speaking");
      const listeningItem = activeItems.find((item) => item.kind === "listening");
      const readingItem = activeItems.find(isReadingLikeItem);
      const grammarItems = activeItems.filter((item) => item.kind === "grammar");
      const vocabularyItems = activeItems.filter(
        (item) => item.kind === "vocabulary" && !isReadingLikeItem(item),
      );

      return [
        createRetellTask({
          level,
          topicId: definition.topic.id,
          topicCode: definition.topic.code,
          topicTitle: definition.topic.title,
          listeningItem,
          readingItem,
          supportItems: [...grammarItems, ...vocabularyItems],
        }),
        createSentenceBuildTask({
          level,
          topicId: definition.topic.id,
          topicCode: definition.topic.code,
          topicTitle: definition.topic.title,
          speakingItem,
          grammarItems,
          vocabularyItems,
        }),
        createMicroWritingTask({
          level,
          topicId: definition.topic.id,
          topicCode: definition.topic.code,
          topicTitle: definition.topic.title,
          speakingItem,
          listeningItem,
          grammarItems,
          vocabularyItems,
        }),
      ].filter((task): task is OutputTask => task !== null);
    })
    .sort(
      (left, right) =>
        levelOrder[left.level] - levelOrder[right.level] ||
        left.topicCode.localeCompare(right.topicCode) ||
        left.id.localeCompare(right.id),
    );
}

export const outputCatalog = buildOutputCatalog();

export function getOutputTask(taskId: string): OutputTask | undefined {
  return outputCatalog.find((task) => task.id === taskId);
}

export function getRetellTaskForListeningSource(
  sourceId: string,
): OutputTask | undefined {
  return outputCatalog.find(
    (task) =>
      task.taskType === "retell" &&
      task.sourceType === "curriculum_listening" &&
      task.sourceId === sourceId,
  );
}

function createRetellTask(input: {
  level: CurriculumCourseCode;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  listeningItem: KnowledgeItemRecord | undefined;
  readingItem: KnowledgeItemRecord | undefined;
  supportItems: KnowledgeItemRecord[];
}): OutputTask | null {
  const source = input.listeningItem ?? input.readingItem;
  if (!source) return null;
  const transcript = firstText(
    source.content.transcript,
    source.content.passage,
    source.content.example,
    source.title,
  );
  const summary = firstText(
    source.content.summary,
    source.content.meaning,
    "先抓住人物、动作和结果，再用自己的话复述。",
  );
  const focus = firstText(
    source.content.focus,
    source.content.listeningFocus,
    "先说谁、在做什么、最后怎么样。",
  );
  const keywords = collectKeywords([source, ...input.supportItems], 3);
  const targetPatterns = collectPatterns(input.supportItems, 2);

  return {
    id: `output-${input.topicCode}-retell`,
    level: input.level,
    topicId: input.topicId,
    topicCode: input.topicCode,
    topicTitle: input.topicTitle,
    title: `${input.topicTitle}复述`,
    scenario: `围绕「${input.topicTitle}」做一段简短复述。`,
    sourceType:
      source.kind === "listening" ? "curriculum_listening" : "curriculum_reading",
    sourceId: source.id,
    taskType: "retell",
    prompt: `${summary}\n\n请先口头复述，再补一句你最想保留的关键信息。`,
    keywords,
    targetPatterns,
    sampleAnswer: transcript,
    coachingNotes: [focus, "先用短句说清楚，再考虑连接句子。"],
    relatedKnowledgeItemIds: [source.id, ...input.supportItems.slice(0, 2).map((item) => item.id)],
    difficulty: source.difficulty,
  };
}

function createSentenceBuildTask(input: {
  level: CurriculumCourseCode;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  speakingItem: KnowledgeItemRecord | undefined;
  grammarItems: KnowledgeItemRecord[];
  vocabularyItems: KnowledgeItemRecord[];
}): OutputTask | null {
  const source = input.speakingItem ?? input.grammarItems[0] ?? input.vocabularyItems[0];
  if (!source) return null;
  const keywordItems = input.vocabularyItems.slice(0, 2);
  const keywords = keywordItems.length > 0
    ? keywordItems.map((item) => item.title)
    : collectKeywords([source], 2);
  const targetPatterns = collectPatterns(input.grammarItems, 2);
  const sampleAnswer = firstText(
    source.content.example,
    source.content.transcript,
    source.title,
  );

  return {
    id: `output-${input.topicCode}-sentence-build`,
    level: input.level,
    topicId: input.topicId,
    topicCode: input.topicCode,
    topicTitle: input.topicTitle,
    title: `${input.topicTitle}造句`,
    scenario: `用本课关键词和句型说出一个真实场景。`,
    sourceType: source.kind === "speaking" ? "curriculum_speaking" : "curriculum_reading",
    sourceId: source.id,
    taskType: "sentence_build",
    prompt: `请至少使用 ${keywords.join(" / ")} 中的一个词，完成 1-2 句日语表达。`,
    keywords,
    targetPatterns,
    sampleAnswer,
    coachingNotes: [
      "先决定主语和动作，再把时间、地点或对象补进去。",
      targetPatterns.length > 0 ? `优先用上句型：${targetPatterns.join(" / ")}` : "先把最短句说顺。",
    ],
    relatedKnowledgeItemIds: [
      source.id,
      ...keywordItems.map((item) => item.id),
      ...input.grammarItems.slice(0, 1).map((item) => item.id),
    ],
    difficulty: source.difficulty,
  };
}

function createMicroWritingTask(input: {
  level: CurriculumCourseCode;
  topicId: string;
  topicCode: string;
  topicTitle: string;
  speakingItem: KnowledgeItemRecord | undefined;
  listeningItem: KnowledgeItemRecord | undefined;
  grammarItems: KnowledgeItemRecord[];
  vocabularyItems: KnowledgeItemRecord[];
}): OutputTask | null {
  const source = input.speakingItem ?? input.listeningItem ?? input.grammarItems[0];
  if (!source) return null;
  const opening = firstText(
    source.content.meaning,
    source.content.summary,
    `围绕 ${input.topicTitle} 组织一段自己的表达。`,
  );
  const keywords = collectKeywords(
    [source, ...input.vocabularyItems, ...input.grammarItems],
    3,
  );
  const targetPatterns = collectPatterns(input.grammarItems, 3);
  const sampleAnswer = [
    firstText(source.content.example, source.content.transcript, source.title),
    firstText(input.listeningItem?.content.transcript, input.listeningItem?.title),
  ]
    .filter(Boolean)
    .join(" ");

  return {
    id: `output-${input.topicCode}-micro-writing`,
    level: input.level,
    topicId: input.topicId,
    topicCode: input.topicCode,
    topicTitle: input.topicTitle,
    title: `${input.topicTitle}短写作`,
    scenario: `把本课输入材料转成 2-4 句自己的表达。`,
    sourceType:
      source.kind === "listening" ? "curriculum_listening" : "curriculum_speaking",
    sourceId: source.id,
    taskType: "micro_writing",
    prompt: `${opening}\n\n请围绕这个场景写 2-4 句，尽量包含时间、动作和原因或感受。`,
    keywords,
    targetPatterns,
    sampleAnswer,
    coachingNotes: [
      "第一句先交代场景，第二句再补动作或判断。",
      "写完后对照关键词，看看有没有漏掉主线信息。",
    ],
    relatedKnowledgeItemIds: [
      source.id,
      ...input.grammarItems.slice(0, 2).map((item) => item.id),
      ...input.vocabularyItems.slice(0, 2).map((item) => item.id),
    ],
    difficulty: source.difficulty + 0.1,
  };
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function isReadingLikeItem(item: KnowledgeItemRecord): boolean {
  return (
    item.kind === "vocabulary" &&
    (typeof item.content.passage === "string" ||
      item.content.contentType === "reading")
  );
}

function collectKeywords(items: KnowledgeItemRecord[], limit: number): string[] {
  const unique = new Set<string>();
  for (const item of items) {
    const candidates = [
      item.title,
      stringField(item.content.reading),
      stringField(item.content.example),
    ];
    for (const candidate of candidates) {
      const normalized = candidate.trim();
      if (!normalized) continue;
      unique.add(normalized);
      if (unique.size >= limit) return [...unique];
    }
  }
  return [...unique];
}

function collectPatterns(items: KnowledgeItemRecord[], limit: number): string[] {
  const unique = new Set<string>();
  for (const item of items) {
    const pattern = stringField(item.content.pattern).trim();
    if (!pattern) continue;
    unique.add(pattern);
    if (unique.size >= limit) break;
  }
  return [...unique];
}

function stringField(value: unknown): string {
  return typeof value === "string" ? value : "";
}
