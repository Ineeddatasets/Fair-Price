"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MagnifyingGlass, Plus, Scales } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Logo } from "./ui";
import { ThemeToggle } from "./ThemeToggle";

const tabs = [
  { href: "/app", label: "Search", icon: MagnifyingGlass, match: (p: string) => p === "/app" || p.startsWith("/app/p/") },
  { href: "/app/check", label: "Check a quote", short: "Check", icon: Scales, match: (p: string) => p.startsWith("/app/check") },
  { href: "/app/add", label: "Add a price", short: "Add", icon: Plus, match: (p: string) => p.startsWith("/app/add") },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[248px_1fr]">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-[100dvh] flex-col border-r border-line px-5 py-6 md:flex">
        <Link href="/" className="px-2 text-lg">
          <Logo />
        </Link>
        <nav className="mt-10 flex flex-col gap-1" aria-label="App">
          {tabs.map((t) => {
            const active = t.match(pathname);
            const Icon = t.icon;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-3 rounded-full px-4 text-[15px] transition-colors ${
                  active ? "bg-ink text-[var(--bg)]" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon size={18} weight="bold" />
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex items-end justify-between gap-3 px-2">
          <p className="text-xs leading-relaxed text-ink-2">
            Metro Manila.
            <br />
            Includes sample data.
          </p>
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-[var(--bg)]/85 px-4 backdrop-blur-md md:hidden">
        <Link href="/">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-[880px] px-4 pb-32 pt-6 md:px-10 md:pb-16 md:pt-12">{children}</main>

      {/* Mobile tab bar */}
      <nav
        aria-label="App"
        className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 gap-1 rounded-full border border-line bg-surface/90 p-1.5 shadow-[0_12px_40px_rgb(var(--shadow)/0.12)] backdrop-blur-md md:hidden"
      >
        {tabs.map((t) => {
          const active = t.match(pathname);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ${
                active ? "bg-ink text-[var(--bg)]" : "text-ink-2"
              }`}
            >
              <Icon size={18} weight="bold" />
              {t.short ?? t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
