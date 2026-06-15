import {
  ArrowRight,
  BookOpen,
  Check,
  Languages,
  LockKeyhole,
  Route,
} from "lucide-react";
import Link from "next/link";
import React from "react";
import type { CurriculumCourseDefinition } from "@/lib/curriculum/types";
import type { CurriculumTopicProgress } from "@/lib/db/repositories/curriculum-repository";

type TopicUnlockState = "completed" | "current" | "in_progress" | "locked";

export interface CurriculumCourseView extends CurriculumCourseDefinition {
  topics: Array<
    CurriculumTopicProgress & {
      unlockState: TopicUnlockState;
      lockReason?: string;
    }
  >;
}

const stateLabel: Record<TopicUnlockState, string> = {
  completed: "已完成",
  current: "当前主题",
  in_progress: "学习中",
  locked: "未解锁",
};

export function TopicOverview({
  kanaCount,
  courses,
}: {
  kanaCount: number;
  courses: readonly CurriculumCourseView[];
}) {
  return (
    <section aria-labelledby="curriculum-title">
      <div className="flex items-end justify-between gap-4 border-b border-stone-300 pb-4">
        <div>
          <h2 id="curriculum-title" className="text-balance text-2xl font-semibold text-stone-950">
            学习路线
          </h2>
          <p className="mt-1 text-pretty text-sm text-stone-600">
            从文字基础进入 N5，并沿真实课程逐级学习到 N1。
          </p>
        </div>
        <span className="text-sm tabular-nums text-stone-600">
          {courses.reduce((count, course) => count + course.topics.length, 1)} 个阶段
        </span>
      </div>

      <div className="grid gap-10 pt-2">
        <div className="grid gap-4 border-b border-stone-300 py-5 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:items-center">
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

        {courses.map((course) => (
          <section key={course.id} aria-labelledby={`${course.code}-title`}>
            <header className="border-b border-stone-300 pb-3">
              <p className="text-sm font-semibold text-red-800">{course.targetLevel} 课程</p>
              <h3 id={`${course.code}-title`} className="mt-1 text-2xl font-semibold text-stone-950">
                {course.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-stone-600">{course.description}</p>
            </header>

            <div className="divide-y divide-stone-300">
              {course.topics.map((topic) => {
                const locked = topic.unlockState === "locked";
                const content = (
                  <>
                    <span className="grid size-12 place-items-center rounded-lg bg-red-50 text-red-800">
                      {locked ? (
                        <LockKeyhole aria-hidden="true" className="size-5" strokeWidth={1.8} />
                      ) : topic.unlockState === "completed" ? (
                        <Check aria-hidden="true" className="size-5" strokeWidth={1.8} />
                      ) : topic.unlockState === "current" ? (
                        <Route aria-hidden="true" className="size-5" strokeWidth={1.8} />
                      ) : (
                        <BookOpen aria-hidden="true" className="size-5" strokeWidth={1.8} />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h4 className="text-balance text-lg font-semibold text-stone-950">
                          {topic.title}
                        </h4>
                        <span className="text-xs font-semibold text-stone-500">
                          {stateLabel[topic.unlockState]}
                        </span>
                      </div>
                      <p className="mt-1 max-w-[65ch] text-pretty text-sm leading-6 text-stone-600">
                        {locked ? topic.lockReason : topic.description}
                      </p>
                      <p className="mt-2 text-sm tabular-nums text-stone-500">
                        {topic.lessonCount} 个课节 · {topic.itemCount} 个学习项
                      </p>
                    </div>
                  </>
                );

                return locked ? (
                  <article
                    key={topic.id}
                    className="grid gap-4 py-5 opacity-75 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:items-center"
                  >
                    {content}
                    <span className="text-sm font-semibold text-stone-500">等待解锁</span>
                  </article>
                ) : (
                  <Link
                    key={topic.id}
                    href={`/library/${topic.code}`}
                    className="grid gap-4 py-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-700 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:items-center"
                  >
                    {content}
                    <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-800">
                      查看课程
                      <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
