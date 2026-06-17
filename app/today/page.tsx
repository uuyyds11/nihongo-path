import { AppShell } from "@/components/app-shell";
import { TodayFlow } from "@/components/learning/today-flow";

export const dynamic = "force-dynamic";

export default function TodayPage() {
  return (
    <AppShell>
      <main className="grid max-w-5xl gap-6">
        <section>
          <p className="text-sm font-semibold text-[#243d66]">今日学习</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-[#1d2420] sm:text-5xl">
            从下一道题开始。
          </h1>
          <p className="mt-4 max-w-[62ch] text-pretty text-base leading-7 text-[#59645d]">
            系统会先安排到期复习，再加入新内容和巩固练习。答错的内容会在稍后换一种形式回来。
          </p>
        </section>
        <TodayFlow />
      </main>
    </AppShell>
  );
}
