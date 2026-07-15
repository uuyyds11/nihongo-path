import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  PremiumActionButton,
  PremiumActionLink,
  PremiumInlineNotice,
  PremiumSkeletonPanel,
  PremiumStatusPanel,
} from "@/components/ui/premium-state";

describe("premium state primitives", () => {
  it("renders links, buttons, status panels, notices and skeletons", () => {
    const click = vi.fn();

    render(
      <>
        <PremiumActionLink href="/today">开始学习</PremiumActionLink>
        <PremiumActionButton onClick={click}>重新加载</PremiumActionButton>
        <PremiumStatusPanel title="暂时没有内容" description="稍后再回来。" />
        <PremiumInlineNotice tone="danger">保存失败</PremiumInlineNotice>
        <PremiumSkeletonPanel aria-label="正在加载" />
      </>,
    );

    expect(screen.getByRole("link", { name: "开始学习" }).getAttribute("href")).toBe(
      "/today",
    );
    expect(screen.getByRole("button", { name: "重新加载" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "暂时没有内容" })).toBeTruthy();
    expect(screen.getByText("保存失败")).toBeTruthy();
    expect(screen.getByLabelText("正在加载")).toBeTruthy();
  });
});
