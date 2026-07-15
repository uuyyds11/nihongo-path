import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BlindListeningStage } from "@/components/listening/blind-listening-stage";
import { RetellingStage } from "@/components/listening/retelling-stage";
import { ShadowingStage } from "@/components/listening/shadowing-stage";
import { pronunciationCoaches } from "@/lib/curriculum/pronunciation-coach";

const coach = pronunciationCoaches.find((item) => item.knowledgeItemId === "speaking-self-introduction")!;

describe("listening lesson stages", () => {
  it("keeps the answer hidden during blind listening", () => {
    render(<BlindListeningStage coach={coach} completed={false} busy={false} onAudioCompleted={vi.fn()} onAudioError={vi.fn()} />);

    expect(screen.queryByText(coach.sentence)).toBeNull();
    expect(screen.queryByText(coach.meaning)).toBeNull();
    expect(screen.getByText("先只听声音")).toBeTruthy();
  });

  it("reveals the original only after an explicit retell hint", () => {
    const reveal = vi.fn();
    const { rerender } = render(
      <RetellingStage coach={coach} originalRevealed={false} retellingCompleted={false} busy={false} onReveal={reveal} onRetellingCompleted={vi.fn()} />,
    );
    expect(screen.queryByText(coach.sentence)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "查看原句提示" }));
    expect(reveal).toHaveBeenCalledOnce();

    rerender(<RetellingStage coach={coach} originalRevealed retellingCompleted={false} busy={false} onReveal={reveal} onRetellingCompleted={vi.fn()} />);
    expect(screen.getAllByText(coach.sentence).length).toBeGreaterThan(0);
  });

  it("allows shadowing completion without microphone access", () => {
    const shadow = vi.fn();
    render(<ShadowingStage coach={coach} selectedIndex={0} shadowedPhraseIds={[]} busy={false} onSelect={vi.fn()} onShadowed={shadow} />);
    fireEvent.click(screen.getByRole("button", { name: "这句已跟读" }));
    expect(shadow).toHaveBeenCalledWith(coach.phrases[0].id);
  });
});
