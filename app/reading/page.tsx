import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ReadingDocumentForm } from "@/components/reading/reading-document-form";
import { getReadingDocuments } from "@/lib/reading/service";
import { ArrowRight, BookOpenText, Bookmark, FilePlus2 } from "lucide-react";
import { PremiumPageHero, PremiumSurface } from "@/components/ui/premium-page";

export const dynamic = "force-dynamic";

export default async function ReadingPage() {
  const documents = await getReadingDocuments();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6 overflow-x-hidden">
        <PremiumPageHero
          eyebrow="阅读实验室"
          title="把真实文章变成自己的学习材料。"
          description="粘贴短文、点击词语、收藏句子。阅读不只停在看完，而是把真实语境转成后续复习材料。"
          icon={BookOpenText}
          aside={
          <Link
            href="/reading/vocabulary"
            className="flex min-h-14 items-center justify-between gap-3 rounded-[18px] bg-white/[0.08] px-4 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/[0.12]"
          >
            <span className="inline-flex items-center gap-2"><Bookmark aria-hidden="true" className="size-4 text-red-200" strokeWidth={1.8} />个人词库</span>
            <span className="tabular-nums text-stone-300">{documents.length} 篇材料</span>
          </Link>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,1.1fr)]">
          <PremiumSurface>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-red-800">我的材料</p>
                <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
                  已导入文章
                </h2>
              </div>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold tabular-nums text-stone-600 ring-1 ring-black/5">
                {documents.length} 篇
              </span>
            </div>

            {documents.length === 0 ? (
              <div className="mt-5 rounded-[22px] bg-stone-50 p-5 ring-1 ring-black/5">
                <p className="font-semibold text-stone-950">还没有阅读材料</p>
                <p className="mt-2 text-pretty leading-7 text-stone-600">
                  导入第一篇文章，或在右侧使用示例文章开始体验点词和收藏。
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-3">
                {documents.map((document) => (
                  <Link
                    key={document.id}
                    href={`/reading/${document.id}`}
                    className="group block rounded-[22px] bg-stone-50 p-4 ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <strong className="min-w-0 text-pretty text-stone-950">{document.title}</strong>
                      <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">
                        {document.level === "free" ? "自由" : document.level.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-pretty text-sm leading-6 text-stone-600">
                      {document.preview}
                    </p>
                    <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold tabular-nums text-stone-500">
                      已收藏 {document.savedItemCount} 项
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 transition-transform group-hover:translate-x-0.5"
                        strokeWidth={1.8}
                      />
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </PremiumSurface>

          <PremiumSurface>
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
                <FilePlus2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
                导入文章
              </p>
              <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
                粘贴一篇你想读的日语短文
              </h2>
              <p className="mt-2 text-pretty text-sm leading-6 text-stone-600">
                正文只保存在你的本地 MySQL 中，来源链接不会被自动抓取。
              </p>
            </div>
            <div className="mt-5">
              <ReadingDocumentForm />
            </div>
          </PremiumSurface>
        </div>
      </main>
    </AppShell>
  );
}
