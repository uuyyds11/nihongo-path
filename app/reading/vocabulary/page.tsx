import { AppShell } from "@/components/app-shell";
import { PersonalVocabulary } from "@/components/reading/personal-vocabulary";
import { getPersonalVocabulary } from "@/lib/reading/service";
import { PremiumMetric, PremiumPageHero } from "@/components/ui/premium-page";
import { Library } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PersonalVocabularyPage() {
  const items = await getPersonalVocabulary();
  return <AppShell><main className="grid max-w-6xl gap-6 overflow-x-hidden"><PremiumPageHero eyebrow="阅读实验室" title="个人词库" description="先完成一次回忆练习，收藏内容就会进入间隔复习。" icon={Library} compact aside={<PremiumMetric label="已收藏" value={`${items.length} 项`} />} /><PersonalVocabulary initialItems={items} /></main></AppShell>;
}
