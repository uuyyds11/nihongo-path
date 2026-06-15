import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReadingDocumentForm } from "@/components/reading/reading-document-form";

describe("ReadingDocumentForm", () => {
  it("fills a usable example article without submitting it", () => {
    render(<ReadingDocumentForm />);
    fireEvent.click(screen.getByRole("button", { name: "使用示例文章" }));
    expect((screen.getByLabelText("标题") as HTMLInputElement).value).toBe("毎日の小さな習慣");
    expect((screen.getByRole("textbox", { name: /日语正文/ }) as HTMLTextAreaElement).value).toContain("日本語");
    expect((screen.getByLabelText("难度") as HTMLSelectElement).value).toBe("n3");
  });
});
