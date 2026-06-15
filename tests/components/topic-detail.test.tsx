import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TopicDetail } from "@/components/library/topic-detail";
import type { CurriculumTopicDetail } from "@/lib/db/repositories/curriculum-repository";

describe("TopicDetail", () => {
  it("renders the topic's actual JLPT level", () => {
    const topic: CurriculumTopicDetail = {
      id: "topic-n4-verb-forms",
      courseCode: "n4",
      courseTitle: "JLPT N4",
      courseOrderIndex: 2,
      code: "n4-verb-forms",
      title: "动词变化与动作连接",
      description: "从ます形过渡到常见动词变化。",
      orderIndex: 1,
      lessonCount: 0,
      itemCount: 0,
      masteryWeights: {
        vocabulary: 0.2,
        kanji: 0,
        grammar: 0.4,
        listening: 0.2,
        speaking: 0.2,
      },
      lessons: [],
    };

    render(<TopicDetail topic={topic} />);

    expect(screen.getByText("JLPT N4 主题课程")).toBeTruthy();
    expect(screen.queryByText("JLPT N5 主题课程")).toBeNull();
  });
});
