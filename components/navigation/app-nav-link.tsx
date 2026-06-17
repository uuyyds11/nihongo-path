"use client";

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
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type AppNavIconName =
  | "dashboard"
  | "today"
  | "progress"
  | "review"
  | "kana"
  | "reading"
  | "listening"
  | "output"
  | "library"
  | "settings";

const icons: Record<AppNavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  today: CalendarDays,
  progress: LineChart,
  review: Repeat,
  kana: BookOpen,
  reading: BookOpenText,
  listening: Headphones,
  output: MicVocal,
  library: Library,
  settings: Settings,
};

export function AppNavLink({
  href,
  label,
  iconName,
}: {
  href: string;
  label: string;
  iconName: AppNavIconName;
}) {
  const pathname = usePathname();
  const Icon = icons[iconName];
  const active =
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3 text-sm font-medium transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600",
        active
          ? "bg-stone-950 text-white shadow-[0_14px_34px_rgba(15,23,42,0.16)]"
          : "text-stone-600 hover:bg-stone-100 hover:text-stone-950",
      )}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
      {label}
    </Link>
  );
}
