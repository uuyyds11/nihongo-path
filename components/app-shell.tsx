import {
  BookOpen,
  BookOpenText,
  CalendarDays,
  Headphones,
  LayoutDashboard,
  Library,
  LineChart,
  MicVocal,
  Repeat,
  Settings,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/progress", label: "成长复盘", icon: LineChart },
  { href: "/today", label: "今日学习", icon: CalendarDays },
  { href: "/kana", label: "五十音", icon: BookOpen },
  { href: "/review", label: "复习", icon: Repeat },
  { href: "/reading", label: "阅读实验室", icon: BookOpenText },
  { href: "/listening", label: "听力实验室", icon: Headphones },
  { href: "/output", label: "输出实验室", icon: MicVocal },
  { href: "/library", label: "资料库", icon: Library },
  { href: "/settings/learning-path", label: "学习路线", icon: Settings },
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
      <div className="mx-auto grid min-h-dvh max-w-[1440px] grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="border-b border-stone-300/80 bg-stone-50/90 px-4 py-4 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <Link className="flex items-center gap-3 text-pretty font-semibold" href="/">
            <span className="grid size-10 place-items-center rounded-lg bg-red-700 text-lg font-bold text-white">
              日
            </span>
            <span>Nihongo Path</span>
          </Link>
          <nav
            className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:grid lg:gap-2"
            aria-label="主导航"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium text-stone-600 hover:bg-white hover:text-stone-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                <item.icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                {item.label}
              </Link>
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
