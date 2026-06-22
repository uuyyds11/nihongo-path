"use client";

import React, { FormEvent, useState } from "react";
import type { SavedReadingItemRecord } from "@/lib/reading/types";

export function PersonalVocabulary({ initialItems }: { initialItems: SavedReadingItemRecord[] }) {
  const [items, setItems] = useState(initialItems);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});

  async function practice(event: FormEvent, item: SavedReadingItemRecord) {
    event.preventDefault();
    const answer = answers[item.id]?.trim();
    if (!answer) return;
    const response = await fetch("/api/reading/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({ savedItemId: item.id, submittedAnswer: answer }),
    });
    const result = await response.json() as { isCorrect?: boolean; error?: string };
    setMessages((current) => ({ ...current, [item.id]: response.ok ? result.isCorrect ? "回答正确，已进入间隔复习。" : `还不稳，正确答案是：${item.surface}` : result.error ?? "提交失败。" }));
  }

  async function remove(id: string) {
    const response = await fetch(`/api/reading/saved-items/${id}`, { method: "DELETE" });
    if (response.ok) setItems((current) => current.filter((item) => item.id !== id));
  }

  if (items.length === 0) return <section className="rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)] ring-1 ring-black/5"><h2 className="text-balance text-2xl font-semibold text-stone-950">个人词库还是空的</h2><p className="mt-2 text-pretty leading-7 text-stone-600">先在文章中收藏一个词语或句子。</p><a href="/reading" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500">前往阅读实验室</a></section>;

  return <section className="grid gap-4">{items.map((item) => (
    <article key={item.id} className="grid gap-4 rounded-[26px] bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.055)] ring-1 ring-black/5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)]">
      <div>
        <div className="flex flex-wrap items-center gap-2"><strong lang="ja" className="break-words text-2xl text-stone-950">{item.surface}</strong><span className="rounded bg-stone-200 px-2 py-1 text-xs font-semibold text-stone-700">{item.itemType === "word" ? "词语" : "句子"}</span></div>
        <p className="mt-2 text-sm text-stone-600">{item.reading ?? item.meaning}</p>
        <p className="mt-3 text-pretty leading-7 text-stone-700">{item.contextSentence}</p>
        <p className="mt-3 text-sm text-stone-500">掌握状态：{masteryLabel(item.masteryLevel)} · {item.dueAt ? `下次复习 ${new Date(item.dueAt).toLocaleDateString("zh-CN")}` : "尚未开始复习"}</p>
      </div>
      <form className="grid content-start gap-3" onSubmit={(event) => void practice(event, item)}>
        <label className="text-sm font-semibold text-stone-900" htmlFor={`practice-${item.id}`}>根据提示输入日语</label>
        <p className="text-pretty text-sm text-stone-600">{item.meaning}</p>
        <input id={`practice-${item.id}`} value={answers[item.id] ?? ""} onChange={(event) => setAnswers((current) => ({ ...current, [item.id]: event.target.value }))} className="min-h-11 min-w-0 rounded-2xl bg-stone-100 px-4 outline-none ring-1 ring-black/5 focus:bg-white focus:ring-2 focus:ring-red-600/25" />
        <div className="flex flex-wrap gap-2"><button type="submit" className="min-h-11 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500">提交并加入复习</button><button type="button" onClick={() => void remove(item.id)} className="min-h-11 rounded-full bg-stone-100 px-4 text-sm font-semibold text-stone-700 ring-1 ring-black/5 hover:bg-stone-200">取消收藏</button></div>
        {messages[item.id] ? <p className="text-pretty text-sm text-stone-700" role="status">{messages[item.id]}</p> : null}
      </form>
    </article>
  ))}</section>;
}

function masteryLabel(value: string | null): string {
  const labels: Record<string, string> = { not_started: "未开始", learning: "学习中", familiar: "逐渐熟悉", proficient: "熟练", mastered: "已掌握" };
  return value ? labels[value] ?? value : "未开始";
}
