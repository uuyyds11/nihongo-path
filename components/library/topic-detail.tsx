import { ArrowLeft, ArrowRight, Clock3, Headphones } from "lucide-react";
import Link from "next/link";
import React from "react";
import { AdvancedContentPanel } from "@/components/library/advanced-content-panel";
import { PronunciationCoach } from "@/components/pronunciation/pronunciation-coach";
import { getPronunciationCoach } from "@/lib/curriculum/pronunciation-coach";
import type { CurriculumTopicDetail } from "@/lib/db/repositories/curriculum-repository";

const kindLabels = {
  kana: "假名",
  vocabulary: "词汇",
  kanji: "汉字",
  grammar: "语法",
  listening: "听力",
  speaking: "口语",
} as const;

export function TopicDetail({ topic }: { topic: CurriculumTopicDetail }) {
  return (
    <main className="grid max-w-6xl gap-7">
      <div>
        <Link
          href="/library"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
          返回课程资料库
        </Link>
        <p className="mt-5 text-sm font-semibold text-red-800">
          {topic.courseTitle} 主题课程
        </p>
        <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
          {topic.title}
        </h1>
        <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">{topic.description}</p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm tabular-nums text-stone-600">
          <span>{topic.lessonCount} 个课节</span>
          <span>{topic.itemCount} 个学习项</span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="lg:sticky lg:top-6 lg:self-start" aria-label="课节导航">
          <p className="mb-3 text-sm font-semibold text-stone-950">课节</p>
          <ol className="grid gap-1 border-l border-stone-300 pl-3">
            {topic.lessons.map((lesson) => (
              <li key={lesson.id}>
                <a
                  href={`#${lesson.id}`}
                  className="block min-h-11 rounded-lg px-3 py-2 text-pretty text-sm font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                >
                  {lesson.orderIndex}. {lesson.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-10">
          {topic.lessons.map((lesson) => (
            <section key={lesson.id} id={lesson.id} className="scroll-mt-6">
              <header className="border-b border-stone-300 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-red-800">第 {lesson.orderIndex} 课</p>
                    <h2 className="mt-1 text-balance text-2xl font-semibold text-stone-950">
                      {lesson.title}
                    </h2>
                    <p className="mt-2 max-w-[65ch] text-pretty text-sm leading-6 text-stone-600">
                      {lesson.description}
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5 text-sm tabular-nums text-stone-500">
                    <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.8} />
                    {lesson.estimatedMinutes} 分钟
                  </span>
                </div>
              </header>

              <div className="divide-y divide-stone-200">
                {lesson.items.map(({ knowledgeItem, explanation, confusionLinks }) => {
                  const pronunciationCoach = getPronunciationCoach(knowledgeItem.id);

                  return (
                  <article key={knowledgeItem.id} className="grid gap-3 py-5 sm:grid-cols-[120px_minmax(0,1fr)]">
                    <div>
                      <span className="inline-flex rounded-md bg-stone-200 px-2 py-1 text-xs font-semibold text-stone-700">
                        {kindLabels[knowledgeItem.kind]}
                      </span>
                      <h3 className="mt-2 break-words text-balance text-lg font-semibold text-stone-950">
                        {knowledgeItem.title}
                      </h3>
                      {typeof knowledgeItem.content.reading === "string" ? (
                        <p className="mt-1 break-words text-sm text-stone-500">
                          {knowledgeItem.content.reading}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-pretty leading-7 text-stone-700">
                        {explanation?.summary ?? String(knowledgeItem.content.meaning ?? "")}
                      </p>
                      {explanation?.examples.map((example) => (
                        <div key={`${knowledgeItem.id}-${example.japanese}`} className="mt-3 bg-white px-4 py-3 shadow-sm">
                          <p className="text-pretty font-medium text-stone-950">{example.japanese}</p>
                          <p className="mt-1 text-pretty text-sm text-stone-600">{example.meaning}</p>
                        </div>
                      ))}
                      <AdvancedContentPanel item={knowledgeItem} />
                      {confusionLinks.map((link) => (
                        <p key={link.id} className="mt-3 text-pretty text-sm leading-6 text-amber-950">
                          <strong>注意：</strong>{link.contrast}
                        </p>
                      ))}
                      {knowledgeItem.kind === "speaking" ? (
                        <div className="mt-6 border-t border-stone-200 pt-6">
                          {pronunciationCoach?.level === "n5" ? (
                            <Link
                              href={`/listening/${knowledgeItem.id}`}
                              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                            >
                              <Headphones aria-hidden="true" className="size-4" strokeWidth={1.8} />
                              开始四阶段听说训练
                            </Link>
                          ) : pronunciationCoach ? (
                            <PronunciationCoach coach={pronunciationCoach} />
                          ) : (
                            <div className="border-l-2 border-red-700 bg-stone-50 px-4 py-3">
                              <p className="text-sm font-semibold text-stone-950">意群跟读</p>
                              <p lang="ja" className="mt-2 break-words leading-7 text-stone-800">
                                {String(knowledgeItem.content.example ?? knowledgeItem.title)}
                              </p>
                              <p className="mt-2 text-sm leading-6 text-stone-600">
                                先按标点分段慢读，再连成完整句；最后不看文字复述核心意思。
                              </p>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-300 pt-5">
        <p className="max-w-[55ch] text-pretty text-sm text-stone-600">
          今日学习会按课节顺序安排新内容，到期复习仍然优先。
        </p>
        <Link
          href="/today"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          开始今日学习
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </Link>
      </div>
    </main>
  );
}
