"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PenMark } from "@/components/pen-mark";
import { verScoreToPercentile } from "@/lib/scoring";
import { cn } from "@/lib/utils";

type Sample = {
  no: number;
  topic: string;
  difficulty: number;
  prompt: string;
  options: string[];
  correct: number;
  picked: number;
  delta: number;
  ladder: { label: string; score: number }[];
};

const SAMPLES: Sample[] = [
  {
    no: 14,
    topic: "Sentence Completions",
    difficulty: 64,
    prompt:
      "The committee’s report was so ______ that even its supporters struggled to find a single clear recommendation in it.",
    options: ["lucid", "equivocal", "concise", "trenchant"],
    correct: 1,
    picked: 1,
    delta: 2.4,
    ladder: [
      { label: "Reading Comprehension Sets", score: 66 },
      { label: "Parajumbles", score: 58 },
      { label: "Sentence Completions", score: 69 },
      { label: "Idioms & Phrases", score: 56 },
    ],
  },
  {
    no: 15,
    topic: "Idioms & Phrases",
    difficulty: 58,
    prompt:
      "After months of delay, the minister finally decided to ______ and announce the unpopular fuel-price revision.",
    options: ["let the cat out of the bag", "bite the bullet", "beat around the bush", "cry wolf"],
    correct: 1,
    picked: 0,
    delta: -1.1,
    ladder: [
      { label: "Sentence Completions", score: 73 },
      { label: "Idioms & Phrases", score: 59 },
      { label: "Parajumbles", score: 55 },
      { label: "Vocabulary Usage", score: 68 },
    ],
  },
  {
    no: 16,
    topic: "Vocabulary Usage",
    difficulty: 71,
    prompt: "Choose the word closest in meaning to OBDURATE, as used in: “The obdurate official refused every appeal.”",
    options: ["pliable", "anxious", "unyielding", "candid"],
    correct: 2,
    picked: 2,
    delta: 1.7,
    ladder: [
      { label: "Conversation Sets", score: 62 },
      { label: "Vocabulary Usage", score: 71 },
      { label: "Paracompletions", score: 64 },
      { label: "Sentence Correction", score: 60 },
    ],
  },
];

// phase 0: question shown · 1: answer marked · 2: examiner's pen + score moves
type Phase = 0 | 1 | 2;

function useTween(target: number, ms = 700) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 4);
      const v = a + (target - a) * e;
      setValue(v);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);
  return value;
}

function LadderRow({
  label,
  score,
  active,
  delta,
  mode,
}: {
  label: string;
  score: number;
  active: boolean;
  delta: number | null;
  mode: "verscore" | "percentile";
}) {
  const target = mode === "verscore" ? score : verScoreToPercentile(score);
  const v = useTween(target);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2">
      <span className={cn("truncate text-[13px]", active ? "text-ink" : "text-ink-2")}>{label}</span>
      <span className="flex items-baseline gap-2 font-mono text-[13px] tnum text-ink">
        {delta !== null ? (
          <span className={cn("rise text-[11px]", delta > 0 ? "text-good" : "text-bad")}>
            {delta > 0 ? "+" : "−"}
            {Math.abs(delta).toFixed(1)}
          </span>
        ) : null}
        {mode === "verscore" ? v.toFixed(1) : `${v.toFixed(1)}%ile`}
      </span>
      <div className="col-span-2 h-1 overflow-hidden rounded-full bg-ink/10">
        <div
          className={cn("h-full rounded-full", active ? "bg-pen" : "bg-ink/45")}
          style={{ width: `${Math.max(2, v)}%` }}
        />
      </div>
    </div>
  );
}

export function QuestionSheet() {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>(0);
  const [mode, setMode] = useState<"verscore" | "percentile">("verscore");
  const still = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

  useEffect(() => {
    if (still) return;
    const t1 = setTimeout(() => setPhase(1), 1500);
    const t2 = setTimeout(() => setPhase(2), 2300);
    const t3 = setTimeout(() => {
      setPhase(0);
      setI((n) => (n + 1) % SAMPLES.length);
    }, 7200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [i, still]);

  const shown: Phase = still ? 2 : phase;
  const q = SAMPLES[i];
  const letters = ["A", "B", "C", "D"];

  return (
    <div className="relative">
      {/* the sheet underneath, for a little depth on the desk */}
      <div
        aria-hidden
        className="absolute inset-x-6 -bottom-3 top-6 rounded-2xl border border-line bg-raised/70"
      />
      <figure
        className="relative overflow-hidden rounded-2xl border border-line bg-raised shadow-float"
        aria-label="Example question from Verbit"
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-3 font-mono text-[11px] text-ink-3 tnum">
          <span>
            Q{q.no} · {q.topic}
          </span>
          <span>Difficulty {q.difficulty}</span>
        </header>

        <div key={i} className="rise px-6 pb-6 pt-6">
          <p className="font-serif text-[19px] leading-[1.5] text-ink text-pretty">{q.prompt}</p>

          <ol className="mt-6 grid gap-1">
            {q.options.map((opt, idx) => {
              const isPicked = shown >= 1 && idx === q.picked;
              const isCorrect = idx === q.correct;
              const wrongPick = shown >= 2 && isPicked && !isCorrect;
              return (
                <li
                  key={opt}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-300",
                    isPicked && !wrongPick && "bg-ink/[0.04]"
                  )}
                >
                  <span className="relative grid h-7 w-7 shrink-0 place-items-center">
                    <span
                      className={cn(
                        "grid h-6 w-6 place-items-center rounded-full border font-mono text-[11px] transition-colors duration-300",
                        isPicked
                          ? "border-ink bg-ink text-canvas"
                          : "border-line-strong text-ink-2"
                      )}
                    >
                      {letters[idx]}
                    </span>
                    {shown >= 2 && isCorrect ? (
                      <PenMark
                        kind="circle"
                        className="absolute -inset-2 h-11 w-11"
                        animate={!still}
                      />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "text-[15px] transition-colors duration-300",
                      wrongPick
                        ? "text-ink-3 line-through decoration-ink-3/60"
                        : shown >= 2 && isCorrect
                          ? "text-ink"
                          : "text-ink-2"
                    )}
                  >
                    {opt}
                  </span>
                  {shown >= 2 && isCorrect ? (
                    <span className="rise ml-auto font-mono text-[11px] text-pen-ink">
                      {q.picked === q.correct ? "Correct" : "Answer"}
                    </span>
                  ) : null}
                  {wrongPick ? (
                    <span className="rise ml-auto font-mono text-[11px] text-ink-3">Your pick</span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border-t border-line bg-canvas/50 px-6 pb-6 pt-4">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[13px] text-ink-2">Your profile</span>
            <div className="flex rounded-lg border border-line p-0.5 text-[12px]" role="tablist">
              {(["verscore", "percentile"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "rounded-md px-2 py-1 transition-colors",
                    mode === m ? "bg-raised text-ink shadow-card" : "text-ink-3 hover:text-ink"
                  )}
                >
                  {m === "verscore" ? "VerScore" : "Percentile"}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4">
            {q.ladder.map((row) => {
              const active = row.label === q.topic;
              const moved = active && shown >= 2;
              return (
                <LadderRow
                  key={`${i}-${row.label}`}
                  label={row.label}
                  score={moved ? row.score + q.delta : row.score}
                  active={active}
                  delta={moved ? q.delta : null}
                  mode={mode}
                />
              );
            })}
          </div>
        </div>
      </figure>
    </div>
  );
}
