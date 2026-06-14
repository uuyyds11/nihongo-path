import { describe, expect, it } from "vitest";
import { mapCurriculumTopicSummaryRow } from "@/lib/db/repositories/curriculum-repository";

describe("curriculum repository", () => {
  it("maps numeric topic summary counts", () => {
    expect(
      mapCurriculumTopicSummaryRow({
        id: "topic-greetings",
        courseCode: "n5",
        courseTitle: "JLPT N5",
        courseOrderIndex: "1",
        code: "greetings",
        title: "问候",
        description: "介绍自己",
        orderIndex: "2",
        lessonCount: "5",
        itemCount: "12",
      }),
    ).toEqual({
      id: "topic-greetings",
      courseCode: "n5",
      courseTitle: "JLPT N5",
      courseOrderIndex: 1,
      code: "greetings",
      title: "问候",
      description: "介绍自己",
      orderIndex: 2,
      lessonCount: 5,
      itemCount: 12,
    });
  });
});
