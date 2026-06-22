"use client";

import React, { FormEvent, useState } from "react";
import { FilePlus2, Sparkles } from "lucide-react";

const sample = {
  title: "毎日の小さな習慣",
  body: "日本語を上手に話すためには、毎日少しずつ練習することが大切です。長い時間勉強できない日でも、短い文章を読んだり、新しい言葉を一つ覚えたりできます。小さな習慣を続けると、できることが少しずつ増えていきます。",
  level: "n3",
};

export function ReadingDocumentForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [level, setLevel] = useState("free");
  const [sourceUrl, setSourceUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/reading/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, level, sourceUrl }),
      });
      const result = await response.json() as { document?: { id: string }; error?: string };
      if (!response.ok || !result.document) throw new Error(result.error ?? "无法创建阅读材料。");
      window.location.assign(`/reading/${result.document.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "无法创建阅读材料。");
      setSubmitting(false);
    }
  }

  function useSample() {
    setTitle(sample.title);
    setBody(sample.body);
    setLevel(sample.level);
    setSourceUrl("");
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
      <label className="grid gap-2 text-sm font-semibold text-stone-900" htmlFor="reading-title">
        标题
        <input
          id="reading-title"
          maxLength={120}
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="min-h-11 rounded-2xl bg-stone-100 px-4 font-normal outline-none ring-1 ring-black/5 focus:bg-white focus:ring-2 focus:ring-red-600/25"
          placeholder="例如：今天读到的一篇短文"
        />
      </label>
      <label className="grid gap-2 text-sm font-semibold text-stone-900" htmlFor="reading-body">
        日语正文
        <textarea
          id="reading-body"
          maxLength={20_000}
          required
          rows={9}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="resize-y rounded-2xl bg-stone-100 px-4 py-3 font-normal leading-7 outline-none ring-1 ring-black/5 focus:bg-white focus:ring-2 focus:ring-red-600/25"
          placeholder="把要阅读的日语文章粘贴到这里"
        />
        <span className="text-right text-xs font-normal tabular-nums text-stone-500">{body.length}/20000</span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold text-stone-900" htmlFor="reading-level">
          难度
          <select
            id="reading-level"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className="min-h-11 rounded-2xl bg-stone-100 px-4 font-normal outline-none ring-1 ring-black/5 focus:bg-white focus:ring-2 focus:ring-red-600/25"
          >
            <option value="free">未标注</option>
            <option value="n5">N5</option>
            <option value="n4">N4</option>
            <option value="n3">N3</option>
            <option value="n2">N2</option>
            <option value="n1">N1</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold text-stone-900" htmlFor="reading-source">
          来源链接（可选）
          <input
            id="reading-source"
            type="url"
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
            className="min-h-11 rounded-2xl bg-stone-100 px-4 font-normal outline-none ring-1 ring-black/5 focus:bg-white focus:ring-2 focus:ring-red-600/25"
            placeholder="https://..."
          />
        </label>
      </div>
      {error ? <p className="text-pretty text-sm text-red-700" role="alert">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500 active:scale-[0.98] disabled:opacity-60"
        >
          <FilePlus2 className="size-4" aria-hidden="true" />
          {submitting ? "正在导入..." : "导入文章"}
        </button>
        <button
          type="button"
          onClick={useSample}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-800 ring-1 ring-black/5 transition hover:bg-stone-200"
        >
          <Sparkles className="size-4" aria-hidden="true" />
          使用示例文章
        </button>
      </div>
    </form>
  );
}
