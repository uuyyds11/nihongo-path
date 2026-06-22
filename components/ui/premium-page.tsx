import React, { type ComponentType, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type PremiumIcon = ComponentType<{
  "aria-hidden"?: boolean;
  className?: string;
  strokeWidth?: number;
}>;

interface PremiumPageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
  icon?: PremiumIcon;
  compact?: boolean;
}

export function PremiumPageHero({
  eyebrow,
  title,
  description,
  aside,
  icon: Icon,
  compact = false,
}: PremiumPageHeroProps) {
  return (
    <section className="overflow-hidden rounded-[36px] bg-black/5 p-1.5 shadow-[0_28px_80px_rgba(8,8,7,0.2)]">
      <div
        className={cn(
          "grid gap-7 rounded-[30px] bg-[#080807] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)]",
          compact ? "p-5 sm:p-7" : "p-6 sm:p-8",
          aside && "lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end",
        )}
      >
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-red-200">
            {Icon ? <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} /> : null}
            {eyebrow}
          </p>
          <h1
            className={cn(
              "mt-4 max-w-4xl text-balance font-semibold leading-[1.08] tracking-tight",
              compact ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl",
            )}
          >
            {title}
          </h1>
          <p className="mt-4 max-w-[65ch] text-pretty leading-7 text-stone-300">{description}</p>
        </div>
        {aside ? (
          <div className="rounded-[26px] bg-white/[0.06] p-1.5 ring-1 ring-white/10">
            <div className="rounded-[20px] bg-white/[0.045] p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]">
              {aside}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function PremiumSurface({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]",
        className,
      )}
      {...props}
    >
      <div className="h-full rounded-[28px] bg-white p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] sm:p-6">
        {children}
      </div>
    </section>
  );
}

export function PremiumMetric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/[0.08] px-4 py-3 ring-1 ring-white/10">
      <p className="text-xs font-semibold text-stone-400">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-white">{value}</p>
    </div>
  );
}
