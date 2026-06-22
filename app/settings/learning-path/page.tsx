import { AppShell } from "@/components/app-shell";
import { LearningPathSettings } from "@/components/learning-path/learning-path-settings";
import { PremiumPageHero } from "@/components/ui/premium-page";
import { Route } from "lucide-react";

export default function LearningPathSettingsPage() {
  return (
    <AppShell>
      <main className="grid max-w-4xl gap-5 overflow-x-hidden">
        <PremiumPageHero eyebrow="学习路线" title="决定下一批新课从哪里开始。" description="你可以随时回到基础，也可以选择更高等级。系统不会因此删除任何学习记录。" icon={Route} compact />
        <LearningPathSettings />
      </main>
    </AppShell>
  );
}
