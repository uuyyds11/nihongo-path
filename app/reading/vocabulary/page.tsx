import { AppShell } from "@/components/app-shell";
import { PersonalVocabulary } from "@/components/reading/personal-vocabulary";
import { getPersonalVocabulary } from "@/lib/reading/service";

export const dynamic = "force-dynamic";

export default async function PersonalVocabularyPage() {
  const items = await getPersonalVocabulary();
  return <AppShell><main className="grid max-w-6xl gap-6"><header><p className="text-sm font-semibold text-red-800">阅读实验室</p><h1 className="mt-2 text-balance text-3xl font-semibold text-stone-950 sm:text-4xl">个人词库</h1><p className="mt-3 max-w-[65ch] text-pretty leading-7 text-stone-600">先完成一次回忆练习，收藏内容就会进入间隔复习。</p></header><PersonalVocabulary initialItems={items} /></main></AppShell>;
}
