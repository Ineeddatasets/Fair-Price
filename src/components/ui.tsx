"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { forwardRef, type ComponentProps, type ReactNode } from "react";

type Variant = "primary" | "ink" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-[1.04]",
  ink: "bg-ink text-[var(--bg)] hover:opacity-90",
  ghost: "border border-line text-ink hover:bg-surface-2",
};

const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,opacity,filter] duration-200 active:scale-[0.97] active:translate-y-px disabled:pointer-events-none disabled:opacity-40";

const sizes = { md: "h-11 px-5 text-[15px]", lg: "h-14 px-7 text-base" };

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  size?: keyof typeof sizes;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </Link>
  );
}

export const Button = forwardRef<
  HTMLButtonElement,
  ComponentProps<"button"> & { variant?: Variant; size?: keyof typeof sizes }
>(function Button({ variant = "primary", size = "md", className = "", ...rest }, ref) {
  return <button ref={ref} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />;
});

export function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors duration-200 active:scale-[0.97] ${
        active ? "border-ink bg-ink text-[var(--bg)]" : "border-line text-ink hover:border-ink-3"
      }`}
    >
      {children}
    </button>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span aria-hidden className="relative inline-block h-6 w-6 rounded-[7px] bg-accent">
        <span className="absolute left-1/2 top-[5px] bottom-[5px] w-[2.5px] -translate-x-1/2 rounded-full bg-accent-ink" />
        <span className="absolute left-[4px] right-[4px] top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-accent-ink/35" />
      </span>
      Fair Price
    </span>
  );
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  y = 24,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
