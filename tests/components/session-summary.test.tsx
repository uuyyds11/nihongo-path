import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { SessionSummary } from "@/components/learning/session-summary";
import type { SessionSummaryRecord } from "@/lib/learning/core-types";

function summary(overrides: Partial<SessionSummaryRecord> = {}): SessionSummaryRecord {
  return {
    completedTaskCount: 6,
    correctCount: 5,
    incorrectCount: 1,
    practicedItemIds: ["kana-a", "kana-i"],
    weakItemIds: ["kana-i"],
    retryTaskCount: 1,
    nextAction: "明天继续复习薄弱项。",
    ...overrides,
  };
}

describe("SessionSummary", () => {
  it("shows review-first guidance for an unstable round", () => {
    render(
      <SessionSummary
        summary={summary({ correctCount: 2, incorrectCount: 4 })}
        targetMinutes={15}
      />,
    );

    expect(screen.getByRole("heading", { name: "先稳住薄弱项，再继续推进。" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "查看复习" }).getAttribute("href")).toBe(
      "/review",
    );
  });

  it("shows light mode copy for a ten minute target", () => {
    render(<SessionSummary summary={summary()} targetMinutes={10} />);

    expect(screen.getByText("轻量保持")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "今天保持住了，先让大脑休息一下。" })).toBeTruthy();
  });

  it("keeps the listening lab as a follow-up action", () => {
    render(
      <SessionSummary
        summary={summary({ correctCount: 6, incorrectCount: 0, weakItemIds: [] })}
        targetMinutes={15}
      />,
    );

    expect(screen.getByRole("link", { name: "听力实验室" }).getAttribute("href")).toBe(
      "/listening",
    );
  });
});
