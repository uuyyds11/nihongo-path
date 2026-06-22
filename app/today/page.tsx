import { AppShell } from "@/components/app-shell";
import { TodayFlow } from "@/components/learning/today-flow";
import { ArrowRight, Clock3, RotateCcw, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default function TodayPage() {
  return (
    <AppShell>
      <main className="grid max-w-6xl gap-6 overflow-x-hidden">
        <section className="overflow-hidden rounded-[36px] bg-black/5 p-1.5 shadow-[0_28px_80px_rgba(8,8,7,0.2)]">
          <div className="grid gap-6 rounded-[30px] bg-[#080807] p-5 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] sm:p-7 lg:grid-cols-[1fr_340px] lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-200">
                <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.8} />
                今日路线
              </p>
              <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                先复习，再推进，今天只处理眼前这一题。
              </h1>
              <p className="mt-4 max-w-[66ch] text-pretty leading-7 text-stone-300">
                到期复习会排在前面，答错的内容稍后换一种形式回来。你只需要继续答题，系统会自动保存进度。
              </p>
            </div>
            <div className="grid gap-3 rounded-[26px] bg-white/[0.06] p-1.5 ring-1 ring-white/10">
              <div className="grid gap-3 rounded-[20px] bg-white/[0.045] p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-white/10">
                  <RotateCcw aria-hidden="true" className="size-5 text-red-200" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-sm font-semibold">先清薄弱项</p>
                  <p className="text-sm text-stone-300">错题和到期 SRS 优先出现。</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-white/10">
                  <ArrowRight aria-hidden="true" className="size-5 text-red-200" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-sm font-semibold">再学新内容</p>
                  <p className="text-sm text-stone-300">读音、假名、词句按路线推进。</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-white/10">
                  <Clock3 aria-hidden="true" className="size-5 text-red-200" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-sm font-semibold">控制节奏</p>
                  <p className="text-sm text-stone-300">10 到 20 分钟都能完成一轮。</p>
                </div>
              </div>
              </div>
            </div>
          </div>
        </section>
        <TodayFlow />
      </main>
    </AppShell>
  );
}
