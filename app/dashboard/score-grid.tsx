"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PenMark } from "@/components/pen-mark";
import { verScoreToPercentile } from "@/lib/scoring";
import { cn } from "@/lib/utils";

type ScoreItem = {
  topic: string;
  verScore: number;
  calibrated: boolean;
  calibrationAttempts: number;
};

export type ViewMode = "verscore" | "percentile";

interface ScoreGridProps {
  items: ScoreItem[];
  viewMode: ViewMode;
  setViewMode?: (mode: ViewMode) => void;
  onAction?: (e: React.MouseEvent) => void;
}

const LONG_FORM = new Set(["Reading Comprehension Sets", "Conversation Sets"]);
const PAUSED = new Set(["Parajumbles"]);
// VerScore → percentile anchors, drawn on every track
const ANCHORS = [
  { v: 50, p: "90" },
  { v: 65, p: "95" },
  { v: 75, p: "98" },
  { v: 85, p: "99" },
];

function CalibrationBubbles({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Calibration ${done} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-3 w-3 rounded-full border",
            i < done ? "border-ink bg-ink" : "border-line-strong"
          )}
        />
      ))}
    </div>
  );
}

function Track({ value, lead }: { value: number; lead: boolean }) {
  return (
    <div className="relative h-5">
      <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
      {ANCHORS.map((a) => (
        <span
          key={a.v}
          className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-line-strong"
          style={{ left: `${a.v}%` }}
        />
      ))}
      <div
        className={cn(
          "absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full transition-[width] duration-700 ease-out",
          lead ? "bg-pen" : "bg-ink/70"
        )}
        style={{ width: `${Math.max(1, Math.min(100, value))}%` }}
      />
      <span
        className={cn(
          "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-raised",
          lead ? "bg-pen" : "bg-ink"
        )}
        style={{ left: `${Math.max(1, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export default function ScoreGrid({ items, viewMode, setViewMode, onAction }: ScoreGridProps) {
  const scored = useMemo(
    () => items.map((item) => ({ ...item, percentile: verScoreToPercentile(item.verScore) })),
    [items]
  );

  const leadTopic = useMemo(() => {
    const cal = scored.filter((s) => s.calibrated && s.verScore > 0);
    if (!cal.length) return null;
    return cal.reduce((a, b) => (b.verScore > a.verScore ? b : a)).topic;
  }, [scored]);

  return (
    <section aria-labelledby="ladder-title" className="rounded-2xl border border-line bg-raised shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h2 id="ladder-title" className="text-[15px] font-medium text-ink">
            VerScore by topic
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Ticks mark the 90th, 95th, 98th and 99th percentile
          </p>
        </div>
        <div className="flex rounded-lg border border-line p-0.5 text-[13px]" role="tablist" aria-label="Score view">
          {(["verscore", "percentile"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={viewMode === m}
              onClick={() => setViewMode?.(m)}
              className={cn(
                "rounded-md px-3 py-1 transition-colors",
                viewMode === m ? "bg-canvas text-ink" : "text-ink-3 hover:text-ink"
              )}
            >
              {m === "verscore" ? "VerScore" : "Percentile"}
            </button>
          ))}
        </div>
      </div>

      <ol className="divide-y divide-line">
        {scored.map((item, idx) => {
          const total = LONG_FORM.has(item.topic) ? 3 : 10;
          const lead = item.topic === leadTopic;
          const paused = PAUSED.has(item.topic);
          const primary = viewMode === "percentile" ? item.percentile : item.verScore;
          const secondary =
            viewMode === "percentile"
              ? `VerScore ${item.verScore.toFixed(1)}`
              : `${item.percentile.toFixed(1)}%ile`;

          return (
            <li
              key={item.topic}
              className="rise grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 px-6 py-4 md:grid-cols-[15rem_minmax(0,1fr)_6.5rem_8rem]"
              style={{ ["--rise-delay" as string]: `${idx * 30}ms` }}
            >
              <div className="min-w-0">
                <p className="truncate font-serif text-[18px] leading-tight text-ink">{item.topic}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-3 tnum">
                  {paused
                    ? "Paused for maintenance"
                    : !item.calibrated
                      ? item.calibrationAttempts === 0
                        ? "Not started"
                        : `Calibrating ${item.calibrationAttempts}/${total}`
                      : "Adaptive"}
                </p>
              </div>

              <div className="order-last col-span-2 md:order-none md:col-span-1">
                {item.calibrated ? (
                  <Track value={item.verScore} lead={lead} />
                ) : (
                  <CalibrationBubbles done={item.calibrationAttempts} total={total} />
                )}
              </div>

              <div className="text-right md:text-left">
                {item.calibrated ? (
                  <>
                    <p className="relative inline-block font-mono text-[20px] leading-none text-ink tnum">
                      {primary.toFixed(1)}
                      {lead ? (
                        <PenMark kind="underline" className="absolute -bottom-2 left-0 h-2 w-full" delay={600} />
                      ) : null}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-ink-3 tnum">{secondary}</p>
                  </>
                ) : (
                  <p className="font-mono text-[13px] text-ink-3">—</p>
                )}
              </div>

              <div className="hidden justify-self-end md:block">
                {paused ? (
                  <Button size="sm" variant="outline" disabled>
                    Practise
                  </Button>
                ) : (
                  <Button asChild size="sm" variant={item.calibrated ? "default" : "outline"}>
                    <Link href={`/practice/${encodeURIComponent(item.topic)}`} onClick={onAction}>
                      {item.calibrated ? "Practise" : "Calibrate"}
                      <ArrowRight size={14} strokeWidth={1.5} />
                    </Link>
                  </Button>
                )}
              </div>

              {/* on small screens the whole row is the link */}
              {!paused ? (
                <Link
                  href={`/practice/${encodeURIComponent(item.topic)}`}
                  onClick={onAction}
                  className="col-span-2 -mt-1 inline-flex items-center gap-1 text-[13px] text-ink-2 md:hidden"
                >
                  {item.calibrated ? "Practise" : "Calibrate"}
                  <ArrowRight size={14} strokeWidth={1.5} />
                </Link>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
