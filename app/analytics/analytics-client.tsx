"use client";

import React, { useEffect, useMemo, useState } from "react";
// ── AnalyticsChart: one line, a quiet grid, the examiner's pen for the score ──
function AnalyticsChart({ chart, viewMode }: { chart: any; viewMode: "verscore" | "percentile" }) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const last = chart.dots[chart.dots.length - 1];
  const area =
    chart.dots.length > 1
      ? `${chart.path} L${last.x} ${chart.height - 28} L${chart.dots[0].x} ${chart.height - 28} Z`
      : "";
  const h = hovered !== null ? chart.dots[hovered] : null;
  return (
    <div className="relative">
      <svg
        width="100%"
        viewBox={`-8 0 ${chart.width + 16} ${chart.height + 24}`}
        className="block overflow-visible"
        role="img"
        aria-label={`${viewMode === "verscore" ? "VerScore" : "Percentile"} over time`}
      >
        <defs>
          <linearGradient id="areaFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pen)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--pen)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {chart.yTicks.map((tick: any, i: number) => (
          <g key={i}>
            <line x1={28} y1={tick.y} x2={chart.width - 28} y2={tick.y} stroke="var(--line)" strokeWidth={1} />
            <text x={20} y={tick.y + 3.5} fontSize={10} fill="var(--ink-3)" textAnchor="end" fontFamily="var(--font-plex-mono)">
              {tick.value}
            </text>
          </g>
        ))}
        {chart.xTicks.map((tick: any, i: number) => (
          <g key={i}>
            <text x={tick.x} y={chart.height - 10} fontSize={10} fill="var(--ink-3)" textAnchor="middle" fontFamily="var(--font-plex-mono)">
              {tick.label.date}
            </text>
            <text x={tick.x} y={chart.height + 4} fontSize={9.5} fill="var(--ink-3)" fillOpacity={0.7} textAnchor="middle" fontFamily="var(--font-plex-mono)">
              {tick.label.time}
            </text>
          </g>
        ))}
        {area ? <path d={area} fill="url(#areaFade)" /> : null}
        <path
          d={chart.path}
          fill="none"
          stroke="var(--pen)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          className="pen-draw"
          style={{ ["--pen-len" as string]: 1, ["--pen-dur" as string]: "900ms" }}
        />
        {h ? <line x1={h.x} y1={28} x2={h.x} y2={chart.height - 28} stroke="var(--line-strong)" strokeDasharray="2 3" /> : null}
        {chart.dots.map((point: any, index: number) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r={hovered === index ? 4.5 : index === chart.dots.length - 1 ? 3.5 : 2.25}
              fill={hovered === index || index === chart.dots.length - 1 ? "var(--pen)" : "var(--raised)"}
              stroke="var(--pen)"
              strokeWidth={1.5}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={12}
              fill="transparent"
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(index)}
            />
          </g>
        ))}
      </svg>
      {h ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line-strong bg-raised px-3 py-2 shadow-float"
          style={{ left: `${((h.x + 8) / (chart.width + 16)) * 100}%`, top: `${(h.y / (chart.height + 24)) * 100}%`, marginTop: -12 }}
        >
          <p className="whitespace-nowrap font-mono text-[13px] text-ink tnum">
            {h.value.toFixed(1)}
            {viewMode === "percentile" ? "%ile" : ""}
            <span className={h.raw.correct ? "ml-2 text-good" : "ml-2 text-bad"}>{h.raw.correct ? "correct" : "wrong"}</span>
          </p>
          <p className="mt-0.5 whitespace-nowrap font-mono text-[11px] text-ink-3 tnum">
            {h.label.date} · {h.label.time} · {h.raw.timeTaken}s
          </p>
        </div>
      ) : null}
    </div>
  );
}

import { TOPICS, Topic } from "@/lib/topics";
import {
  percentileToVerScore,
  verScoreToPercentile,
} from "@/lib/scoring";
import { Input } from "@/components/ui/input";
import { AppHeader } from "@/components/app-header";
import { cn } from "@/lib/utils";

type AttemptPoint = {
  id: string;
  createdAt: string;
  verScore: number;
  percentile: number;
  correct: boolean;
  timeTaken: number;
  difficulty: number;
};

type Summary = {
  total: number;
  correct: number;
  accuracy: number;
  avgTime: number;
  lastVerScore: number;
  lastPercentile: number;
};

type AnalyticsResponse = {
  summary: Summary;
  attempts: AttemptPoint[];
};

const DEFAULT_TOPIC = TOPICS[0];

export default function AnalyticsClient() {
  const [topic, setTopic] = useState<Topic>(DEFAULT_TOPIC);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [viewMode, setViewMode] = useState<"verscore" | "percentile">(
    "verscore"
  );
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isActive = true;
    const fetchAnalytics = async () => {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("topic", topic);
      if (start) params.set("start", start);
      if (end) params.set("end", end);
      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (!res.ok) {
        setData(null);
        setLoading(false);
        return;
      }
      const json = (await res.json()) as AnalyticsResponse;
      if (isActive) {
        setData(json);
        setLoading(false);
      }
    };

    fetchAnalytics();

    return () => {
      isActive = false;
    };
  }, [topic, start, end]);

  const points = data?.attempts ?? [];

  const chart = useMemo(() => {
    const width = 1120;
    const height = 300;
    const padding = 28;
    if (!points.length) {
      return { width, height, path: "", dots: [], xTicks: [], yTicks: [], xLabels: [], yLabels: [] };
    }

    const scaledValues = points.map((item) => {
      const value = viewMode === "verscore" ? item.verScore : item.percentile;
      return value;
    });

    const maxValue = 100;
    const usableWidth = width - padding * 2;
    const usableHeight = height - padding * 2;

    // X axis: time (hour:minute AM/PM) and date
    const xLabels = points.map((item) => {
      const d = new Date(item.createdAt);
      return {
        time: d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }),
        date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      };
    });

    const dots = scaledValues.map((value, index) => {
      const x =
        points.length === 1
          ? width / 2
          : padding + (index / (points.length - 1)) * usableWidth;
      const y = padding + (1 - value / maxValue) * usableHeight;
      return { x, y, value, label: xLabels[index], raw: points[index] };
    });

    const path = dots
      .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
      .join(" ");

    // X ticks: 5 evenly spaced
    const xTicks = Array.from({ length: Math.min(5, points.length) }, (_, i) => {
      const idx = Math.round((i / 4) * (points.length - 1));
      const x =
        points.length === 1
          ? width / 2
          : padding + (idx / (points.length - 1)) * usableWidth;
      return { x, label: xLabels[idx] };
    });

    // Y ticks: 5 evenly spaced
    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const value = maxValue - (i * maxValue) / 4;
      const y = padding + (1 - value / maxValue) * usableHeight;
      return { y, value: Math.round(value) };
    });

    return { width, height, path, dots, xTicks, yTicks };
  }, [points, viewMode]);

  const summary = data?.summary;
  const displayValue = viewMode === "verscore" ? summary?.lastVerScore ?? 0 : summary?.lastPercentile ?? 0;
  const altValue =
    viewMode === "verscore"
      ? summary
        ? verScoreToPercentile(summary.lastVerScore)
        : 0
      : summary
        ? percentileToVerScore(summary.lastPercentile)
        : 0;

  const accuracy = summary?.accuracy ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 pb-16 pt-10">
        <div className="rise flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[12px] text-ink-3">Analytics</p>
            <h1 className="mt-2 font-serif text-[40px] leading-[1.05] tracking-[-0.015em] text-ink">{topic}</h1>
          </div>
          <div className="flex rounded-lg border border-line p-0.5 text-[13px]" role="tablist" aria-label="Score view">
            {(["verscore", "percentile"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={viewMode === m}
                onClick={() => setViewMode(m)}
                className={cn(
                  "rounded-md px-3 py-1 transition-colors",
                  viewMode === m ? "bg-raised text-ink shadow-card" : "text-ink-3 hover:text-ink"
                )}
              >
                {m === "verscore" ? "VerScore" : "Percentile"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-end gap-4">
          <label className="flex min-w-[240px] flex-col gap-1.5">
            <span className="text-[13px] text-ink-3">Topic</span>
            <select
              value={topic}
              onChange={(event) => setTopic(event.target.value as Topic)}
              className="h-10 rounded-lg border border-line-strong bg-raised px-3 text-sm text-ink transition-colors hover:border-ink/30 focus-visible:border-ink focus-visible:outline-none"
            >
              {TOPICS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-ink-3">From</span>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-[168px] font-mono tnum" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-ink-3">To</span>
            <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-[168px] font-mono tnum" />
          </label>
          {start || end ? (
            <button
              className="h-10 px-2 text-[13px] text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink"
              onClick={() => {
                setStart("");
                setEnd("");
              }}
            >
              Clear dates
            </button>
          ) : null}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-line py-6 md:grid-cols-4">
          <div>
            <p className="text-[13px] text-ink-3">{viewMode === "verscore" ? "Latest VerScore" : "Latest percentile"}</p>
            <p className="mt-2 font-mono text-[28px] leading-none text-ink tnum">
              {displayValue.toFixed(1)}
              {viewMode === "percentile" ? <span className="text-ink-3">%ile</span> : null}
            </p>
            <p className="mt-2 text-[13px] text-ink-2 tnum">
              {viewMode === "verscore" ? `${altValue.toFixed(1)}%ile` : `VerScore ${altValue.toFixed(1)}`}
            </p>
          </div>
          <div>
            <p className="text-[13px] text-ink-3">Accuracy</p>
            <p className="mt-2 font-mono text-[28px] leading-none text-ink tnum">
              {accuracy}
              <span className="text-ink-3">%</span>
            </p>
            <div className="mt-3 h-1 w-full max-w-[140px] overflow-hidden rounded-full bg-ink/10">
              <div className="h-full rounded-full bg-ink" style={{ width: `${accuracy}%` }} />
            </div>
          </div>
          <div>
            <p className="text-[13px] text-ink-3">Attempts</p>
            <p className="mt-2 font-mono text-[28px] leading-none text-ink tnum">{summary?.total ?? 0}</p>
            <p className="mt-2 text-[13px] text-ink-2 tnum">{summary?.correct ?? 0} correct</p>
          </div>
          <div>
            <p className="text-[13px] text-ink-3">Average time</p>
            <p className="mt-2 font-mono text-[28px] leading-none text-ink tnum">
              {summary?.avgTime ?? 0}
              <span className="text-ink-3">s</span>
            </p>
            <p className="mt-2 text-[13px] text-ink-2">per question</p>
          </div>
        </div>

        <section className="mt-8 rounded-2xl border border-line bg-raised p-6 shadow-card">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-medium text-ink">
                {viewMode === "verscore" ? "VerScore over time" : "Percentile over time"}
              </h2>
              <p className="mt-0.5 font-mono text-[12px] text-ink-3 tnum">{points.length} attempts</p>
            </div>
            {loading ? <span className="ink-wait font-mono text-[12px] text-ink-3">Loading</span> : null}
          </div>
          {points.length === 0 && !loading ? (
            <div className="grid place-items-center rounded-xl border border-dashed border-line-strong px-6 py-16 text-center">
              <p className="font-serif text-xl text-ink">No attempts in this range</p>
              <p className="mt-2 text-[14px] text-ink-3">Widen the dates or practise this topic to start the line</p>
            </div>
          ) : (
            <AnalyticsChart key={`${topic}-${viewMode}-${points.length}`} chart={chart} viewMode={viewMode} />
          )}
        </section>
      </main>
    </div>
  );
}
