import { AppShell } from "@/components/app-shell";
import { KanaLearningPanel } from "@/components/kana/kana-learning-panel";
import { getKanaPageData } from "@/lib/app-data";
import { BookOpen, Ear, Mic2, PanelsTopLeft } from "lucide-react";
import { PremiumPageHero } from "@/components/ui/premium-page";

export const dynamic = "force-dynamic";

export default async function KanaPage() {
  const data = await getKanaPageData();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6 overflow-x-hidden">
        <PremiumPageHero
          eyebrow="五十音"
          title="在路线变陡之前，先把基础打稳。"
          description="五十音不只背表格。认读、听音、平片互认和跟读交替练，后面的单词和句子才会轻很多。"
          icon={BookOpen}
          aside={<div className="grid grid-cols-2 gap-2">
            <ModeHint icon={BookOpen} label="认读" text="看到假名说出读音" />
            <ModeHint icon={Ear} label="听音" text="听到读音选假名" />
            <ModeHint icon={PanelsTopLeft} label="平片" text="平假名和片假名互认" />
            <ModeHint icon={Mic2} label="发音" text="看口型提示跟读" />
          </div>}
        />
        <KanaLearningPanel
          kanaRows={data.kanaRows}
          initialModeProgress={data.modeProgress}
          initialPronunciationProgress={data.pronunciationProgress}
        />
      </main>
    </AppShell>
  );
}

function ModeHint({
  icon: Icon,
  label,
  text,
}: {
  icon: typeof BookOpen;
  label: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.08] p-3 ring-1 ring-white/10">
      <Icon aria-hidden="true" className="size-4 text-red-200" strokeWidth={1.8} />
      <p className="mt-2 text-sm font-semibold text-white">{label}</p>
      <p className="mt-1 text-xs leading-5 text-stone-300">{text}</p>
    </div>
  );
}
