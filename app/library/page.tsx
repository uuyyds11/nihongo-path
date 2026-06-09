import { AppShell } from "@/components/app-shell";
import { getLibraryData } from "@/lib/app-data";

export default function LibraryPage() {
  const data = getLibraryData();

  return (
    <AppShell>
      <main className="grid gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">资料库</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            查资料可以，但不要把学习变成闲逛。
          </h1>
        </section>
        <section className="grid gap-4 xl:grid-cols-3">
          <article className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
            <p className="text-sm font-semibold text-red-800">五十音</p>
            <h2 className="mt-2 text-2xl font-semibold tabular-nums text-stone-950">{data.kanaCount} 个基础假名</h2>
            <p className="mt-3 text-pretty leading-7 text-stone-600">平假名、片假名、罗马音和行分组。</p>
          </article>
          <article className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
            <p className="text-sm font-semibold text-red-800">N5 词汇</p>
            <h2 className="mt-2 text-2xl font-semibold tabular-nums text-stone-950">{data.vocabulary.length} 个入门词</h2>
            <div className="mt-4 grid gap-2">
              {data.vocabulary.map((word) => (
                <span key={word.id} className="text-pretty text-sm text-stone-600">{word.kana} - {word.meaning}</span>
              ))}
            </div>
          </article>
          <article className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
            <p className="text-sm font-semibold text-red-800">N5 语法</p>
            <h2 className="mt-2 text-2xl font-semibold tabular-nums text-stone-950">{data.grammar.length} 个入门句型</h2>
            <div className="mt-4 grid gap-2">
              {data.grammar.map((point) => (
                <span key={point.id} className="text-pretty text-sm text-stone-600">{point.title} - {point.meaning}</span>
              ))}
            </div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
