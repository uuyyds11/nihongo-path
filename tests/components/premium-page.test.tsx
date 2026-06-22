import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import {
  PremiumMetric,
  PremiumPageHero,
  PremiumSurface,
} from "@/components/ui/premium-page";

describe("premium page primitives", () => {
  it("renders semantic hero, surface and metric content", () => {
    render(
      <>
        <PremiumPageHero
          eyebrow="成长复盘"
          title="看见学习变化"
          description="整理本周学习结果。"
        />
        <PremiumSurface aria-label="复盘内容">内容</PremiumSurface>
        <PremiumMetric label="连续学习" value="6 天" />
      </>,
    );

    expect(screen.getByRole("heading", { name: "看见学习变化" })).toBeTruthy();
    expect(screen.getByLabelText("复盘内容").textContent).toContain("内容");
    expect(screen.getByText("6 天")).toBeTruthy();
  });
});
