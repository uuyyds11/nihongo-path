import { AppShell } from "@/components/app-shell";
import { TopicOverview } from "@/components/library/topic-overview";
import { getCurriculumLibraryData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const data = await getCurriculumLibraryData();

  return (
    <AppShell>
      <main className="grid max-w-5xl gap-8">
        <section>
          <p className="text-sm font-semibold text-red-800">课程资料库</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight text-stone-950 sm:text-4xl">
            从 N5 基础走向 N4 日常表达。
          </h1>
          <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
            按真实场景学习词汇、语法、听力和口语；新主题按掌握证据逐步解锁。
          </p>
        </section>
        <TopicOverview kanaCount={data.kanaCount} courses={data.courses} />
      </main>
    </AppShell>
  );
}
