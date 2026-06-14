import { describe, expect, it } from "vitest";
import { experiencesPlansTopic } from "@/lib/curriculum/topics/n4/experiences-plans";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("N4 experiences and plans topic", () => {
  it("depends on verb forms and exposes three lessons", () => {
    expect(experiencesPlansTopic.topic).toMatchObject({
      courseId: "course-n4",
      orderIndex: 2,
      prerequisiteTopicId: "topic-n4-verb-forms",
    });
    expect(experiencesPlansTopic.lessons).toHaveLength(3);
    expect(validateCurriculum([experiencesPlansTopic])).toEqual([]);
  });
});
