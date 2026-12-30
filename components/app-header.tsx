"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { Menu, X } from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import SignOutButton from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string };

export function AppHeader({ isAdmin: isAdminProp, className }: { isAdmin?: boolean; className?: string }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const authed = status === "authenticated";
  const isAdmin = isAdminProp ?? (session?.user as { isAdmin?: boolean } | undefined)?.isAdmin === true;

  const items: NavItem[] = authed
    ? [
        { href: "/dashboard", label: "Dashboard" },
        { href: "/analytics", label: "Analytics" },
        { href: "/about", label: "About" },
        ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
      ]
    : [{ href: "/about", label: "About" }];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const links = (vertical = false) =>
    items.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={isActive(item.href) ? "page" : undefined}
        className={cn(
          "relative rounded-md px-3 text-sm transition-colors",
          vertical ? "flex h-10 items-center" : "inline-flex h-8 items-center",
          isActive(item.href)
            ? "text-ink"
            : "text-ink-2 hover:bg-ink/5 hover:text-ink"
        )}
      >
        {item.label}
        {isActive(item.href) && !vertical ? (
          <span className="absolute inset-x-3 -bottom-[13px] h-px bg-ink" />
        ) : null}
      </Link>
    ));

  return (
    <header className={cn("border-b border-line", className)}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">{links()}</nav>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {authed ? (
            <SignOutButton />
          ) : status === "unauthenticated" ? (
            <>
              <Link
                href="/auth/sign-in"
                className="px-2 text-sm text-ink-2 transition-colors hover:text-ink"
              >
                Log in
              </Link>
              <Button asChild size="sm">
                <Link href="/auth/sign-in">Start practising</Link>
              </Button>
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-ink/5"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      {open ? (
        <div className="rise border-t border-line px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col">{links(true)}</nav>
          <div className="mt-3 border-t border-line pt-3">
            {authed ? (
              <SignOutButton />
            ) : (
              <Button asChild className="w-full">
                <Link href="/auth/sign-in">Start practising</Link>
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
