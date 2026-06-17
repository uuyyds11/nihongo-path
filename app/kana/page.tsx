import { AppShell } from "@/components/app-shell";
import { KanaLearningPanel } from "@/components/kana/kana-learning-panel";
import { getKanaPageData } from "@/lib/app-data";
import { BookOpen, Ear, Mic2, PanelsTopLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function KanaPage() {
  const data = await getKanaPageData();

  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6">
        <section className="grid gap-5 rounded-lg border border-stone-300 bg-white p-5 shadow-sm sm:p-6 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="text-sm font-semibold text-red-800">五十音</p>
            <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
              在路线变陡之前，先把基础打稳。
            </h1>
            <p className="mt-4 max-w-[64ch] text-pretty leading-7 text-stone-600">
              五十音不是只背表格：认读、听音、平片互认和跟读要交替练，后面的单词和句子才会轻很多。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ModeHint icon={BookOpen} label="认读" text="看到假名说出读音" />
            <ModeHint icon={Ear} label="听音" text="听到读音选假名" />
            <ModeHint icon={PanelsTopLeft} label="平片" text="平假名和片假名互认" />
            <ModeHint icon={Mic2} label="发音" text="看口型提示跟读" />
          </div>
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
    <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
      <Icon aria-hidden="true" className="size-4 text-red-800" strokeWidth={1.8} />
      <p className="mt-2 text-sm font-semibold text-stone-950">{label}</p>
      <p className="mt-1 text-xs leading-5 text-stone-600">{text}</p>
    </div>
  );
}
