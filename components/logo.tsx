"use client";

import type { HTMLAttributes } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** The mark is an examiner's tick, which is also a V. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("h-5 w-5", className)}>
      <path
        d="M3.5 11.5c1.9 1.5 3.7 3.7 5 6.5C11.4 11.6 15.2 6.6 20.5 3"
        fill="none"
        stroke="var(--pen)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className }: HTMLAttributes<HTMLDivElement>) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const href = status === "authenticated" ? "/dashboard" : "/";
  // Don't show name on public pages — avoids a flash before AuthRedirect kicks in
  const showName =
    status === "authenticated" &&
    !!session?.user?.name &&
    pathname !== "/" &&
    !pathname.startsWith("/auth");

  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-3 rounded-md", className)}
    >
      <span className="inline-flex items-center gap-1.5">
        <LogoMark />
        <span className="font-serif text-[22px] font-medium leading-none tracking-[-0.01em] text-ink">
          Verbit
        </span>
      </span>
      {showName && (
        <>
          <span className="h-4 w-px bg-line-strong" />
          <span className="text-sm text-ink-2">{session!.user!.name!.split(" ")[0]}</span>
        </>
      )}
    </Link>
  );
}
