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
            按真实场景学习 N5。
          </h1>
          <p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">
            每个主题由五个短课节组成，包含词汇、汉字、语法、听力和口语。课程内容会按顺序进入每日学习。
          </p>
        </section>
        <TopicOverview kanaCount={data.kanaCount} topics={data.topics} />
      </main>
    </AppShell>
  );
}
