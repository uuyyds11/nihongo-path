import Link from "next/link";
import type { ReactNode } from "react";
import {
  AppNavLink,
  type AppNavIconName,
} from "@/components/navigation/app-nav-link";
import { cn } from "@/lib/utils";

const navGroups: Array<{
  label: string;
  items: Array<{ href: string; label: string; iconName: AppNavIconName }>;
}> = [
  {
    label: "学习",
    items: [
      { href: "/", label: "仪表盘", iconName: "dashboard" },
      { href: "/today", label: "今日学习", iconName: "today" },
      { href: "/progress", label: "成长复盘", iconName: "progress" },
      { href: "/review", label: "复习", iconName: "review" },
      { href: "/kana", label: "五十音", iconName: "kana" },
    ],
  },
  {
    label: "实验室",
    items: [
      { href: "/reading", label: "阅读实验室", iconName: "reading" },
      { href: "/listening", label: "听力实验室", iconName: "listening" },
      { href: "/output", label: "输出实验室", iconName: "output" },
    ],
  },
  {
    label: "资料与设置",
    items: [
      { href: "/library", label: "资料库", iconName: "library" },
      { href: "/settings/learning-path", label: "学习路线", iconName: "settings" },
    ],
  },
];

export function AppShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="min-h-dvh bg-stone-100 text-stone-950">
      <div className="mx-auto grid min-h-dvh max-w-[1440px] grid-cols-1 lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="border-b border-stone-300/80 bg-stone-50/95 px-4 py-4 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <Link className="flex items-center gap-3 text-pretty font-semibold" href="/">
            <span className="grid size-10 place-items-center rounded-lg bg-red-700 text-lg font-bold text-white shadow-sm">
              日
            </span>
            <span className="leading-tight">
              <span className="block">Nihongo Path</span>
              <span className="block text-xs font-medium text-stone-500">每日学习工作台</span>
            </span>
          </Link>
          <nav
            className="mt-4 flex gap-4 overflow-x-auto pb-1 lg:mt-8 lg:grid lg:gap-6 lg:overflow-visible lg:pb-0"
            aria-label="主导航"
          >
            {navGroups.map((group) => (
              <div key={group.label} className="grid min-w-max gap-2 lg:min-w-0">
                <p className="px-3 text-xs font-semibold text-stone-500">{group.label}</p>
                <div className="flex gap-1 lg:grid lg:gap-1">
                  {group.items.map((item) => (
                    <AppNavLink
                      key={item.href}
                      href={item.href}
                      label={item.label}
                      iconName={item.iconName}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>
        <div className={cn("min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8", className)}>
          {children}
        </div>
      </div>
    </div>
  );
}
