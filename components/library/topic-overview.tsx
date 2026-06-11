import { ArrowRight, BookOpen, Languages } from "lucide-react";
import Link from "next/link";
import type { CurriculumTopicSummary } from "@/lib/db/repositories/curriculum-repository";

export function TopicOverview({
  kanaCount,
  topics,
}: {
  kanaCount: number;
  topics: CurriculumTopicSummary[];
}) {
  return (
    <section aria-labelledby="curriculum-title">
      <div className="flex items-end justify-between gap-4 border-b border-stone-300 pb-4">
        <div>
          <h2 id="curriculum-title" className="text-balance text-2xl font-semibold text-stone-950">
            学习路线
          </h2>
          <p className="mt-1 text-pretty text-sm text-stone-600">从文字基础进入三个 N5 日常主题。</p>
        </div>
        <span className="text-sm tabular-nums text-stone-600">{topics.length + 1} 个阶段</span>
      </div>

      <div className="divide-y divide-stone-300">
        <div className="grid gap-4 py-5 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:items-center">
          <span className="grid size-12 place-items-center rounded-lg bg-stone-200 text-stone-700">
            <Languages aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <div>
            <h3 className="text-balance text-lg font-semibold text-stone-950">五十音基础</h3>
            <p className="mt-1 text-pretty text-sm leading-6 text-stone-600">
              {kanaCount} 个基础假名，包含认读、听音、平片互认和发音练习。
            </p>
          </div>
          <Link
            href="/kana"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            查看五十音
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
          </Link>
        </div>

        {topics.map((topic) => (
          <article
            key={topic.id}
            className="grid gap-4 py-5 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:items-center"
          >
            <span className="grid size-12 place-items-center rounded-lg bg-red-50 text-red-800">
              <BookOpen aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-balance text-lg font-semibold text-stone-950">{topic.title}</h3>
              <p className="mt-1 max-w-[65ch] text-pretty text-sm leading-6 text-stone-600">
                {topic.description}
              </p>
              <p className="mt-2 text-sm tabular-nums text-stone-500">
                {topic.lessonCount} 个课节 · {topic.itemCount} 个学习项
              </p>
            </div>
            <Link
              href={`/library/${topic.code}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              查看课程
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
