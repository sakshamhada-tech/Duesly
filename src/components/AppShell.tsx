"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Home, Plus, Settings, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/brand";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const TABS = [
  { href: "/home", label: "Home", Icon: Home },
  { href: "/members", label: "Members", Icon: Users },
  { href: "/attendance", label: "Attendance", Icon: CalendarCheck },
  { href: "/settings", label: "Settings", Icon: Settings },
] as const;

export function AppShell({ businessName, children }: { businessName: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [fabOpen, setFabOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      {/* Sidebar: desktop only */}
      <aside className="hidden w-60 shrink-0 flex-col gap-1 border-r bg-sidebar p-4 lg:flex">
        <p className="px-3 pb-4 text-lg font-semibold">{APP_NAME}</p>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {TABS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-muted",
                isActive(href) && "bg-muted",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex min-h-14 items-center border-b bg-background/95 px-4 backdrop-blur">
          <h1 className="truncate text-lg font-semibold">{businessName}</h1>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 lg:pb-12">{children}</main>
      </div>

      {/* Floating add menu */}
      {fabOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-20 bg-black/20"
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
              className="flex min-h-11 items-center rounded-full bg-background px-5 text-sm font-medium shadow-lg ring-1 ring-border"
            >
              Add member
            </Link>
            <Link
              role="menuitem"
              href="/settings/import"
              onClick={() => setFabOpen(false)}
              className="flex min-h-11 items-center rounded-full bg-background px-5 text-sm font-medium shadow-lg ring-1 ring-border"
            >
              Import members
            </Link>
            <Link
              role="menuitem"
              href="/members"
              onClick={() => setFabOpen(false)}
              className="flex min-h-11 items-center rounded-full bg-background px-5 text-sm font-medium shadow-lg ring-1 ring-border"
            >
              Record payment
            </Link>
          </div>
        )}
        <button
          type="button"
          aria-label={fabOpen ? "Close add menu" : "Add"}
          aria-expanded={fabOpen}
          onClick={() => setFabOpen((o) => !o)}
          className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"
        >
          {fabOpen ? <X className="size-6" aria-hidden /> : <Plus className="size-6" aria-hidden />}
        </button>
      </div>

      {/* Bottom tab bar: under 1024px */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {TABS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground",
              isActive(href) && "font-semibold text-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
