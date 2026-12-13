"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Home, Plus, Settings, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/brand";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { LogoMark } from "@/components/LogoMark";
import { useT } from "@/i18n/client";

const TABS = [
  { href: "/home", key: "shell.home", Icon: Home },
  { href: "/members", key: "shell.members", Icon: Users },
  { href: "/attendance", key: "shell.attendance", Icon: CalendarCheck },
  { href: "/settings", key: "shell.settings", Icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const [fabOpen, setFabOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      {/* Sidebar: desktop only */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r bg-sidebar p-4 lg:flex">
        <Link href="/home" className="mb-4 flex items-center gap-2.5 rounded-xl px-3 py-2 text-lg font-bold tracking-tight">
          <LogoMark size={30} />
          {APP_NAME}
        </Link>
        <nav aria-label={t("shell.mainNav")} className="flex flex-col gap-1">
          {TABS.map(({ href, key, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive(href) && "bg-accent font-semibold text-accent-text hover:bg-accent hover:text-accent-text",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {t(key)}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex min-h-14 items-center gap-2.5 border-b bg-background/85 px-4 backdrop-blur-md">
          <Link href="/home" className="flex min-h-11 items-center gap-2.5 font-bold tracking-tight lg:hidden">
            <LogoMark size={28} />
            {APP_NAME}
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <main className="page-in mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>

      {/* Floating add menu */}
      {fabOpen && (
        <button
          type="button"
          aria-label={t("shell.closeMenu")}
          className="fixed inset-0 z-20 bg-black/30 backdrop-blur-[1px]"
          onClick={() => setFabOpen(false)}
        />
      )}
      <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
        {fabOpen && (
          <div className="flex flex-col gap-2" role="menu">
            <Link
              role="menuitem"
              href="/members/new"
              onClick={() => setFabOpen(false)}
              className="flex min-h-11 items-center rounded-full bg-card px-5 text-sm font-medium shadow-card ring-1 ring-border"
            >
              {t("shell.addMember")}
            </Link>
            <Link
              role="menuitem"
              href="/settings/import"
              onClick={() => setFabOpen(false)}
              className="flex min-h-11 items-center rounded-full bg-card px-5 text-sm font-medium shadow-card ring-1 ring-border"
            >
              {t("shell.importMembers")}
            </Link>
            <Link
              role="menuitem"
              href="/members"
              onClick={() => setFabOpen(false)}
              className="flex min-h-11 items-center rounded-full bg-card px-5 text-sm font-medium shadow-card ring-1 ring-border"
            >
              {t("shell.recordPayment")}
            </Link>
          </div>
        )}
        <button
          type="button"
          aria-label={fabOpen ? t("shell.closeAddMenu") : t("shell.add")}
          aria-expanded={fabOpen}
          onClick={() => setFabOpen((o) => !o)}
          className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-primary-foreground shadow-lg shadow-brand/30 outline-none focus-visible:ring-3 focus-visible:ring-saffron"
        >
          {fabOpen ? <X className="size-6" aria-hidden /> : <Plus className="size-6" aria-hidden />}
        </button>
      </div>

      {/* Bottom tab bar: under 1024px */}
      <nav
        aria-label={t("shell.mainNav")}
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {TABS.map(({ href, key, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground",
              isActive(href) && "font-semibold text-accent-text",
            )}
          >
            {isActive(href) && <span aria-hidden className="absolute top-0 h-[3px] w-8 rounded-b-full bg-accent-text" />}
            <Icon className="size-5" aria-hidden />
            {t(key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
