import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdvancedContentPanel } from "@/components/library/advanced-content-panel";
import type { KnowledgeItemRecord } from "@/lib/learning/core-types";

function item(
  kind: KnowledgeItemRecord["kind"],
  content: Record<string, unknown>,
): KnowledgeItemRecord {
  return {
    id: "advanced-item",
    topicId: "topic-n2-test",
    kind,
    slug: "advanced-item",
    title: "高级材料",
    content,
    difficulty: 5,
    primarySkill: kind === "listening" ? "listening" : "vocabulary",
    active: true,
  };
}

describe("AdvancedContentPanel", () => {
  it("shows a reading passage, focus, and summary", () => {
    render(
      <AdvancedContentPanel
        item={item("vocabulary", {
          contentType: "reading",
          passage: "これは読解本文です。",
          focus: "找出转折。",
          summary: "文章讨论学习方法。",
        })}
      />,
    );
    expect(screen.getByText("阅读正文")).toBeTruthy();
    expect(screen.getByText("これは読解本文です。")).toBeTruthy();
    expect(screen.getByText("找出转折。")).toBeTruthy();
  });

  it("keeps the listening transcript visible", () => {
    render(
      <AdvancedContentPanel
        item={item("listening", {
          transcript: "本日のニュースをお伝えします。",
          focus: "记录原因。",
          summary: "新闻摘要。",
        })}
      />,
    );
    expect(screen.getByText("听力原文")).toBeTruthy();
    expect(screen.getByText("本日のニュースをお伝えします。")).toBeTruthy();
  });
});
