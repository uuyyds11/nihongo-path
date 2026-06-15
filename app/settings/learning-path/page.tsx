import { AppShell } from "@/components/app-shell";
import { LearningPathSettings } from "@/components/learning-path/learning-path-settings";

export default function LearningPathSettingsPage() {
  return (
    <AppShell>
      <main className="grid max-w-4xl gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">学习路线</p>
          <h1 className="mt-2 text-balance text-3xl font-semibold text-stone-950 sm:text-4xl">
            决定下一批新课从哪里开始。
          </h1>
          <p className="mt-3 max-w-[62ch] text-pretty leading-7 text-stone-600">
            你可以随时回到基础，也可以选择更高等级。系统不会因此删除任何学习记录。
          </p>
        </section>
        <LearningPathSettings />
      </main>
    </AppShell>
  );
}
