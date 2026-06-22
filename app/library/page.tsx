import { AppShell } from "@/components/app-shell";
import { TopicOverview } from "@/components/library/topic-overview";
import { getCurriculumLibraryData } from "@/lib/app-data";
import { PremiumMetric, PremiumPageHero } from "@/components/ui/premium-page";
import { LibraryBig } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const data = await getCurriculumLibraryData();

  return (
    <AppShell>
      <main className="grid max-w-5xl gap-6 overflow-x-hidden">
        <PremiumPageHero eyebrow="课程资料库" title="从 N5 基础走向 N1 综合表达。" description="按真实场景学习词汇、语法、听力和口语；新主题按掌握证据逐步解锁。" icon={LibraryBig} aside={<div className="grid grid-cols-2 gap-2"><PremiumMetric label="假名基础" value={`${data.kanaCount} 项`} /><PremiumMetric label="课程等级" value={`${data.courses.length} 级`} /></div>} />
        <TopicOverview kanaCount={data.kanaCount} courses={data.courses} />
      </main>
    </AppShell>
  );
}
