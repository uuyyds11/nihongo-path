import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  TopicOverview,
  type CurriculumCourseView,
} from "@/components/library/topic-overview";

const topicBase = {
  id: "topic-n4-verb-forms",
  courseCode: "n4" as const,
  courseTitle: "JLPT N4",
  courseOrderIndex: 2,
  code: "n4-verb-forms",
  title: "动词变化与动作连接",
  description: "动词变化基础",
  orderIndex: 1,
  lessonCount: 3,
  itemCount: 12,
  startedItemCount: 0,
  completedItemCount: 0,
};

describe("TopicOverview", () => {
  it("groups N4 topics and keeps available topics interactive", () => {
    const courses: CurriculumCourseView[] = [
      {
        id: "course-n4",
        code: "n4",
        title: "JLPT N4",
        description: "基础日语向日常理解与表达进阶",
        targetLevel: "N4",
        orderIndex: 2,
        topics: [
          { ...topicBase, unlockState: "current" },
          {
            ...topicBase,
            id: "topic-n4-experiences-plans",
            code: "n4-experiences-plans",
            title: "经历、想法与计划",
            orderIndex: 2,
            unlockState: "available",
          },
        ],
      },
    ];

    render(<TopicOverview kanaCount={71} courses={courses} />);

    expect(screen.getByRole("heading", { name: "JLPT N4" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /动词变化与动作连接/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /经历、想法与计划/ }),
    ).toBeTruthy();
    expect(screen.getByText("可自由选择")).toBeTruthy();
  });
});
