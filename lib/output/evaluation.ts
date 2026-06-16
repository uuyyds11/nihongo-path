import type {
  OutputEvaluationResult,
  OutputTask,
  OutputTaskType,
} from "@/lib/output/types";

const punctuationPattern = /[\s.,!?;:'"()[\]{}\-_/\\~`@#$%^&*+=<>|，。！？、；：（）【】《》“”‘’]/gu;

export function normalizeOutputSubmission(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(punctuationPattern, "")
    .trim();
}

export function evaluateOutputSubmission(
  task: Pick<OutputTask, "taskType" | "keywords">,
  submitted: string,
): OutputEvaluationResult {
  const normalizedSubmitted = normalizeOutputSubmission(submitted);
  const minLength = minimumLength(task.taskType);
  const charCount = [...normalizedSubmitted].length;
  const matchedKeywords = task.keywords.filter((keyword) =>
    normalizedSubmitted.includes(normalizeOutputSubmission(keyword)),
  );
  const missingKeywords = task.keywords.filter(
    (keyword) => !matchedKeywords.includes(keyword),
  );
  const hasEnoughContent = charCount >= minLength;
  const keywordRequirementMet =
    task.keywords.length === 0 || matchedKeywords.length > 0;

  if (hasEnoughContent && keywordRequirementMet) {
    return {
      normalizedSubmitted,
      charCount,
      minLength,
      matchedKeywords,
      missingKeywords,
      rating: "pass",
      accepted: true,
      message: "这一轮输出已经成形，可以进入对照修正。",
    };
  }

  if (charCount >= Math.max(4, Math.floor(minLength * 0.6))) {
    return {
      normalizedSubmitted,
      charCount,
      minLength,
      matchedKeywords,
      missingKeywords,
      rating: "almost",
      accepted: false,
      message:
        missingKeywords.length > 0
          ? "句子已经起步了，再把提示里的关键词带进去会更完整。"
          : "内容已经有了，再补充一点，让表达更完整。",
    };
  }

  return {
    normalizedSubmitted,
    charCount,
    minLength,
    matchedKeywords,
    missingKeywords,
    rating: "retry",
    accepted: false,
    message: "先用关键词搭一个最短表达，再继续往外扩。",
  };
}

function minimumLength(taskType: OutputTaskType): number {
  switch (taskType) {
    case "sentence_build":
      return 6;
    case "retell":
      return 10;
    case "micro_writing":
      return 18;
  }
}
