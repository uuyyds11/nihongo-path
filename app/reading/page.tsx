import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ReadingDocumentForm } from "@/components/reading/reading-document-form";
import { getReadingDocuments } from "@/lib/reading/service";
import { ArrowRight, BookOpenText, Bookmark, FilePlus2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ReadingPage() {
  const documents = await getReadingDocuments();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6">
        <header className="grid gap-5 rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <BookOpenText aria-hidden="true" className="size-4" strokeWidth={1.8} />
              阅读实验室
            </p>
            <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
              把真实文章变成自己的学习材料。
            </h1>
            <p className="mt-4 max-w-[66ch] text-pretty leading-7 text-stone-600">
              粘贴短文、点击词语、收藏句子。阅读不再只是看完，而是把真实语境转成后续复习材料。
            </p>
          </div>
          <Link
            href="/reading/vocabulary"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-stone-300 bg-stone-50 px-4 text-sm font-semibold text-stone-800 hover:border-red-400 hover:text-red-800"
          >
            <Bookmark aria-hidden="true" className="size-4" strokeWidth={1.8} />
            个人词库
          </Link>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,1.1fr)]">
          <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-red-800">我的材料</p>
                <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
                  已导入文章
                </h2>
              </div>
              <span className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold tabular-nums text-stone-600">
                {documents.length} 篇
              </span>
            </div>

            {documents.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-stone-300 bg-white p-5">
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
                    className="group block rounded-lg border border-stone-200 bg-white p-4 hover:border-red-400"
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
          </section>

          <section className="rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6">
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
          </section>
        </div>
      </main>
    </AppShell>
  );
}
