import { allCurriculum } from "@/lib/curriculum";
import type { CurriculumCourseCode } from "@/lib/curriculum/types";
import type { ListeningTrack } from "@/lib/listening/types";

const levelOrder: Record<CurriculumCourseCode, number> = {
  n5: 1,
  n4: 2,
  n3: 3,
  n2: 4,
  n1: 5,
};

export function buildListeningCatalog(): ListeningTrack[] {
  return allCurriculum
    .flatMap((definition) => {
      const level = definition.topic.courseId.replace(
        "course-",
        "",
      ) as CurriculumCourseCode;

      return definition.knowledgeItems
        .filter((item) => item.kind === "listening" && item.active)
        .map((item): ListeningTrack => {
          const transcript = firstText(
            item.content.transcript,
            item.content.example,
            item.title,
          );

          return {
            knowledgeItemId: item.id,
            topicId: definition.topic.id,
            topicCode: definition.topic.code,
            topicTitle: definition.topic.title,
            level,
            title: item.title,
            transcript,
            summary: firstText(
              item.content.summary,
              item.content.meaning,
              "完成精听并复述主要信息。",
            ),
            focus: firstText(
              item.content.focus,
              item.content.listeningFocus,
              "先抓住人物、时间、地点和动作，再核对完整表达。",
            ),
            sentences: splitListeningSentences(transcript),
            difficulty: item.difficulty,
            audioPath: `/audio/listening/${encodeURIComponent(item.id)}.mp3`,
          };
        });
    })
    .sort(
      (left, right) =>
        levelOrder[left.level] - levelOrder[right.level] ||
        left.topicCode.localeCompare(right.topicCode) ||
        left.knowledgeItemId.localeCompare(right.knowledgeItemId),
    );
}

export const listeningCatalog = buildListeningCatalog();

export function getListeningTrack(
  knowledgeItemId: string,
): ListeningTrack | undefined {
  return listeningCatalog.find(
    (track) => track.knowledgeItemId === knowledgeItemId,
  );
}

export function splitListeningSentences(text: string): string[] {
  const compact = text.replace(/\r\n?/g, "\n").trim();
  if (!compact) return [];

  const sentences = compact.match(/[^。！？!?\n]+[。！？!?]?/gu) ?? [];
  return sentences.map((sentence) => sentence.trim()).filter(Boolean);
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

