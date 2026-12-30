import * as React from "react";
import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
  tone = "ink",
}: {
  value: number;
  className?: string;
  tone?: "ink" | "pen" | "warn";
}) {
  const fill = { ink: "bg-ink", pen: "bg-pen", warn: "bg-warn" }[tone];
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-ink/10", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", fill)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
