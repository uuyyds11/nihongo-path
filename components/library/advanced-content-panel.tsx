import React from "react";
import type { KnowledgeItemRecord } from "@/lib/learning/core-types";

export function AdvancedContentPanel({
  item,
}: {
  item: KnowledgeItemRecord;
}) {
  const isReading = item.content.contentType === "reading";
  const isListening = item.kind === "listening" && item.content.transcript;
  if (!isReading && !isListening) return null;

  const body = isReading ? item.content.passage : item.content.transcript;
  return (
    <section className="mt-4 border-l-2 border-red-700 bg-stone-50 px-4 py-4 sm:px-5">
      <p className="text-xs font-semibold text-red-800">
        {isReading ? "阅读正文" : "听力原文"}
      </p>
      <p lang="ja" className="mt-2 max-w-[68ch] whitespace-pre-wrap break-words leading-8 text-stone-900">
        {String(body)}
      </p>
      <dl className="mt-4 grid gap-3 border-t border-stone-200 pt-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-stone-950">关注点</dt>
          <dd className="mt-1 leading-6 text-stone-600">{String(item.content.focus)}</dd>
        </div>
        <div>
          <dt className="font-semibold text-stone-950">内容概括</dt>
          <dd className="mt-1 leading-6 text-stone-600">{String(item.content.summary)}</dd>
        </div>
      </dl>
    </section>
  );
}
