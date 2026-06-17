"use client";

import { BookmarkPlus, ExternalLink, Library, MousePointer2, Trash2 } from "lucide-react";
import React, { useMemo, useState } from "react";
import type { ReadingToken, ReadingWorkspaceData, SavedReadingItemRecord } from "@/lib/reading/types";

export function ReadingWorkspace({ initialData }: { initialData: ReadingWorkspaceData }) {
  const [selected, setSelected] = useState<{ token: ReadingToken; sentence: string } | null>(null);
  const [savedItems, setSavedItems] = useState(initialData.savedItems);
  const [error, setError] = useState("");
  const savedKeys = useMemo(
    () => new Set(savedItems.map((item) => `${item.itemType}:${item.surface}`)),
    [savedItems],
  );

  async function save(itemType: "word" | "sentence", surface: string, contextSentence: string) {
    setError("");
    try {
      const response = await fetch("/api/reading/saved-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: initialData.document.id, itemType, surface, contextSentence }),
      });
      const result = await response.json() as { item?: SavedReadingItemRecord; error?: string };
      if (!response.ok || !result.item) throw new Error(result.error ?? "收藏失败。");
      setSavedItems((current) =>
        current.some((item) => item.id === result.item?.id) ? current : [result.item!, ...current],
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "收藏失败。");
    }
  }

  async function removeDocument() {
    if (!window.confirm("删除这篇材料？相关收藏会停止进入新的复习。")) return;
    const response = await fetch(`/api/reading/documents/${initialData.document.id}`, { method: "DELETE" });
    if (response.ok) window.location.assign("/reading");
  }

  return (
    <main className="grid max-w-6xl gap-6">
      <header className="grid gap-4 rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-[1fr_auto] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-red-800">
            阅读实验室 · {initialData.document.level === "free" ? "自由阅读" : initialData.document.level.toUpperCase()}
          </p>
          <h1 className="mt-2 max-w-4xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
            {initialData.document.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {initialData.document.sourceUrl ? (
              <a
                href={initialData.document.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-red-800 hover:underline"
              >
                查看原始来源
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            ) : null}
            <span className="text-sm text-stone-500">已收藏 {savedItems.length} 个词句</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void removeDocument()}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:border-red-300 hover:text-red-800"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          删除材料
        </button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6" aria-label="文章正文">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
            <div>
              <p className="text-sm font-semibold text-red-800">正文阅读</p>
              <p className="mt-1 text-sm text-stone-600">点击带下划线的词语查看解释，句子可直接收藏。</p>
            </div>
            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold tabular-nums text-stone-600">
              {initialData.sentences.length} 句
            </span>
          </div>

          <div className="grid gap-5">
            {initialData.sentences.map((sentence, index) => (
              <article key={sentence.id} className="rounded-lg border border-stone-200 bg-stone-50 p-4">
                <div lang="ja" className="text-pretty text-xl leading-10 text-stone-950">
                  {sentence.tokens.map((token, tokenIndex) =>
                    token.wordLike ? (
                      <button
                        key={`${sentence.id}-${tokenIndex}`}
                        type="button"
                        onClick={() => setSelected({ token, sentence: sentence.text })}
                        className={`rounded px-0.5 text-left underline underline-offset-4 hover:bg-red-50 ${
                          token.entry ? "decoration-red-400" : "decoration-dotted decoration-stone-400"
                        }`}
                        title={token.entry ? "查看词语解释" : "本地词库暂无释义"}
                      >
                        {token.text}
                      </button>
                    ) : (
                      <span key={`${sentence.id}-${tokenIndex}`}>{token.text}</span>
                    ),
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs tabular-nums text-stone-500">句子 {index + 1}</span>
                  <button
                    type="button"
                    disabled={savedKeys.has(`sentence:${sentence.text}`)}
                    onClick={() => void save("sentence", sentence.text, sentence.text)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:border-red-400 disabled:opacity-50"
                  >
                    <BookmarkPlus className="size-4" aria-hidden="true" />
                    {savedKeys.has(`sentence:${sentence.text}`) ? "已收藏句子" : "收藏句子"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="h-fit rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm xl:sticky xl:top-6">
          <p className="text-sm font-semibold text-red-800">词语助手</p>
          {selected ? (
            <div className="mt-4 grid gap-4">
              <div className="rounded-lg border border-stone-200 bg-white p-4">
                <strong lang="ja" className="break-words text-3xl text-stone-950">
                  {selected.token.text}
                </strong>
                {selected.token.entry ? (
                  <>
                    <p className="mt-2 text-sm text-stone-600">
                      {selected.token.entry.reading ?? "暂无读音"} · {selected.token.entry.courseCode}
                    </p>
                    <p className="mt-3 text-pretty leading-7 text-stone-800">
                      {selected.token.entry.meaning}
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-pretty leading-7 text-stone-600">
                    本地课程词库暂无可靠释义，因此不会自动生成学习卡。
                  </p>
                )}
              </div>
              {selected.token.entry ? (
                <button
                  type="button"
                  disabled={savedKeys.has(`word:${selected.token.entry.surface}`)}
                  onClick={() => void save("word", selected.token.entry!.surface, selected.sentence)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                >
                  <BookmarkPlus className="size-4" aria-hidden="true" />
                  {savedKeys.has(`word:${selected.token.entry.surface}`) ? "已加入个人词库" : "加入个人词库"}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-stone-300 bg-white p-4">
              <MousePointer2 aria-hidden="true" className="size-6 text-stone-500" strokeWidth={1.8} />
              <p className="mt-3 text-pretty leading-7 text-stone-600">
                点击正文中带下划线的词语查看读音和含义。
              </p>
            </div>
          )}
          {error ? <p className="mt-4 text-pretty text-sm text-red-700" role="alert">{error}</p> : null}
          <a
            href="/reading/vocabulary"
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-800 hover:underline"
          >
            <Library aria-hidden="true" className="size-4" strokeWidth={1.8} />
            查看个人词库（{savedItems.length}）
          </a>
        </aside>
      </div>
    </main>
  );
}
