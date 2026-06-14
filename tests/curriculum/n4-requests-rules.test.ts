import { describe, expect, it } from "vitest";
import { requestsRulesTopic } from "@/lib/curriculum/topics/n4/requests-rules";
import { validateCurriculum } from "@/lib/curriculum/validate";

describe("N4 requests and rules topic", () => {
  it("depends on experiences and covers permission contrasts", () => {
    expect(requestsRulesTopic.topic.prerequisiteTopicId).toBe(
      "topic-n4-experiences-plans",
    );
    expect(requestsRulesTopic.confusionLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceKnowledgeItemId: "grammar-temo-ii-n4",
          targetKnowledgeItemId: "grammar-tewa-ikenai-n4",
        }),
      ]),
    );
    expect(validateCurriculum([requestsRulesTopic])).toEqual([]);
  });
});
