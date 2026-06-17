"use client";

import { BookOpen, CalendarDays, LayoutDashboard, Library, Repeat } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/today", label: "今日学习", icon: CalendarDays },
  { href: "/kana", label: "五十音", icon: BookOpen },
  { href: "/review", label: "复习", icon: Repeat },
  { href: "/library", label: "资料库", icon: Library },
];

export function AppShell({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-[#f5f6f3] text-[#1d2420]">
      <div className="mx-auto grid min-h-dvh max-w-[1480px] grid-cols-1 lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="border-b border-[#d8ddd4] bg-[#fbfcf8]/95 px-4 py-4 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <Link className="flex items-center gap-3 text-pretty font-semibold" href="/">
            <span className="grid size-10 place-items-center rounded-lg bg-[#243d66] text-lg font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255_/_0.25)]">
              日
            </span>
            <span className="leading-tight">
              <span className="block text-sm text-[#1d2420]">Nihongo Path</span>
              <span className="block text-xs font-medium text-[#66716a]">每日学习路线</span>
            </span>
          </Link>
          <nav
            className="mt-4 flex gap-1 overflow-x-auto [scrollbar-width:none] lg:mt-8 lg:grid lg:gap-1.5 [&::-webkit-scrollbar]:hidden"
            aria-label="主导航"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d66]",
                    isActive
                      ? "bg-white text-[#1d2420] shadow-sm"
                      : "text-[#59645d] hover:bg-white hover:text-[#1d2420]",
                  )}
                >
                  <item.icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className={cn("min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8", className)}>{children}</div>
      </div>
    </div>
  );
}
