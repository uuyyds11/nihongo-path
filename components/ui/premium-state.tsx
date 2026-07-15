import Link from "next/link";
import React, { type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type PremiumActionVariant = "primary" | "secondary" | "ghost";

interface PremiumActionStyleProps {
  variant?: PremiumActionVariant;
  className?: string;
}

interface PremiumActionLinkProps extends PremiumActionStyleProps {
  href: string;
  children: ReactNode;
  icon?: LucideIcon;
}

interface PremiumStatusPanelProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  tone?: "neutral" | "danger" | "success";
  actions?: ReactNode;
  className?: string;
}

interface PremiumInlineNoticeProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
  tone?: "neutral" | "danger" | "success";
}

export function PremiumActionLink({
  href,
  children,
  icon: Icon,
  variant = "primary",
  className,
}: PremiumActionLinkProps) {
  return (
    <Link href={href} className={cn(actionClassName(variant), className)}>
      {children}
      {Icon ? <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} /> : null}
    </Link>
  );
}

export function PremiumActionButton({
  children,
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & PremiumActionStyleProps) {
  return (
    <button type="button" className={cn(actionClassName(variant), className)} {...props}>
      {children}
    </button>
  );
}

export function PremiumStatusPanel({
  title,
  description,
  icon: Icon,
  tone = "neutral",
  actions,
  className,
}: PremiumStatusPanelProps) {
  const StatusIcon = Icon ?? (tone === "danger" ? AlertCircle : CheckCircle2);

  return (
    <section
      className={cn(
        "grid min-h-72 place-items-center overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]",
        className,
      )}
    >
      <div className="grid h-full w-full place-items-center rounded-[28px] bg-white px-5 py-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
        <div className="max-w-md">
          <span
            className={cn(
              "mx-auto grid size-13 place-items-center rounded-2xl",
              tone === "danger" && "bg-red-50 text-red-800 ring-1 ring-red-900/10",
              tone === "success" && "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-900/10",
              tone === "neutral" && "bg-stone-100 text-stone-950 ring-1 ring-black/5",
            )}
          >
            <StatusIcon aria-hidden="true" className="size-6" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-balance text-2xl font-semibold tracking-tight text-stone-950">
            {title}
          </h2>
          <p className="mt-2 text-pretty text-sm leading-6 text-stone-600">
            {description}
          </p>
          {actions ? <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}

export function PremiumInlineNotice({
  children,
  tone = "neutral",
  className,
  ...props
}: PremiumInlineNoticeProps) {
  const Icon = tone === "danger" ? AlertCircle : CheckCircle2;

  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-2xl px-3 py-2 text-pretty text-sm font-medium ring-1",
        tone === "danger" && "bg-red-50 text-red-900 ring-red-900/10",
        tone === "success" && "bg-emerald-50 text-emerald-800 ring-emerald-900/10",
        tone === "neutral" && "bg-stone-50 text-stone-700 ring-black/5",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} />
      {children}
    </p>
  );
}

export function PremiumSkeletonPanel({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[34px] bg-black/5 p-1.5 shadow-[0_22px_65px_rgba(15,23,42,0.08)]",
        className,
      )}
      {...props}
    >
      <div className="rounded-[28px] bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
        <div className="border-b border-black/5 bg-stone-50/80 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-stone-200 text-stone-400">
              <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.8} />
            </span>
            <div className="grid flex-1 gap-2">
              <div className="h-4 w-28 rounded-full bg-stone-200" />
              <div className="h-2 w-full rounded-full bg-stone-200" />
            </div>
          </div>
        </div>
        <div className="grid min-h-80 content-center gap-4 p-5 sm:p-6">
          <div className="h-5 w-36 rounded-full bg-stone-200" />
          <div className="h-20 w-52 rounded-[22px] bg-stone-200" />
          <div className="h-12 w-full rounded-2xl bg-stone-200" />
        </div>
      </div>
    </section>
  );
}

function actionClassName(variant: PremiumActionVariant) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60",
    variant === "primary" &&
      "bg-red-600 text-white shadow-[0_12px_28px_rgba(220,38,38,0.22)] hover:bg-red-500",
    variant === "secondary" &&
      "bg-stone-100 text-stone-950 ring-1 ring-black/5 hover:bg-stone-200",
    variant === "ghost" && "text-stone-700 hover:bg-stone-100 hover:text-stone-950",
  );
}
