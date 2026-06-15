import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ReadingDocumentForm } from "@/components/reading/reading-document-form";
import { getReadingDocuments } from "@/lib/reading/service";

export const dynamic = "force-dynamic";

export default async function ReadingPage() {
  const documents = await getReadingDocuments();
  return <AppShell><main className="grid max-w-6xl gap-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold text-red-800">阅读实验室</p><h1 className="mt-2 text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">把真实文章变成自己的学习材料。</h1></div><Link href="/reading/vocabulary" className="inline-flex min-h-11 w-fit items-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800">个人词库</Link></header>
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(360px,1.15fr)]">
      <section><h2 className="text-balance text-xl font-semibold text-stone-950">我的材料</h2>{documents.length === 0 ? <div className="mt-4 border border-stone-300 bg-stone-50 p-5"><p className="font-semibold text-stone-950">还没有阅读材料</p><p className="mt-2 text-pretty leading-7 text-stone-600">导入第一篇文章，或在右侧使用示例文章。</p></div> : <div className="mt-4 grid gap-3">{documents.map((document) => <Link key={document.id} href={`/reading/${document.id}`} className="block border border-stone-300 bg-stone-50 p-4 hover:border-red-400"><div className="flex items-center justify-between gap-3"><strong className="text-stone-950">{document.title}</strong><span className="text-xs font-semibold text-red-800">{document.level === "free" ? "自由" : document.level.toUpperCase()}</span></div><p className="mt-2 line-clamp-2 text-pretty text-sm leading-6 text-stone-600">{document.preview}</p><p className="mt-3 text-xs tabular-nums text-stone-500">已收藏 {document.savedItemCount} 项</p></Link>)}</div>}</section>
      <section className="border border-stone-300 bg-stone-50 p-5 sm:p-6"><h2 className="text-balance text-xl font-semibold text-stone-950">导入文章</h2><p className="mt-2 text-pretty text-sm leading-6 text-stone-600">正文只保存在你的本地 MySQL 中，来源链接不会被自动抓取。</p><div className="mt-5"><ReadingDocumentForm /></div></section>
    </div>
  </main></AppShell>;
}
