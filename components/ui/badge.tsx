import * as React from "react";
import { cn } from "@/lib/utils";

/** Quiet meta text with an optional status dot. Not a glowing pill. */
export function Badge({
  className,
  dot,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { dot?: "good" | "bad" | "warn" | "pen" | "muted" }) {
  const dotColor = {
    good: "bg-good",
    bad: "bg-bad",
    warn: "bg-warn",
    pen: "bg-pen",
    muted: "bg-ink-3",
  } as const;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-ink-2 tnum",
        className
      )}
      {...props}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dotColor[dot])} /> : null}
      {children}
    </div>
  );
}
