import { AppShell } from "@/components/app-shell";
import { KanaLearningPanel } from "@/components/kana/kana-learning-panel";
import { getKanaPageData } from "@/lib/app-data";

export const dynamic = "force-dynamic";

export default async function KanaPage() {
  const data = await getKanaPageData();

  return (
    <AppShell>
      <main className="grid gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">五十音</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            在路线变陡之前，先把基础打稳。
          </h1>
        </section>
        <KanaLearningPanel
          kanaRows={data.kanaRows}
          initialModeProgress={data.modeProgress}
          initialPronunciationProgress={data.pronunciationProgress}
        />
      </main>
    </AppShell>
  );
}
