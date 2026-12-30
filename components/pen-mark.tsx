import { cn } from "@/lib/utils";

/**
 * The examiner's red pen. Hand-drawn strokes that mark the one thing
 * that matters on a screen: the right answer, the score that moved.
 */
type Kind = "circle" | "tick" | "underline" | "cross";

const PATHS: Record<Kind, { d: string; viewBox: string; len: number; width: number }> = {
  // an ellipse that does not quite close, the way a pen circles a letter
  circle: {
    viewBox: "0 0 100 100",
    d: "M62 9C38 4 10 20 8 49c-2 28 22 44 46 42 26-2 40-22 38-45C90 22 70 8 44 12",
    len: 1,
    width: 4.5,
  },
  tick: {
    viewBox: "0 0 100 100",
    d: "M10 54c8 6 18 16 26 30 14-30 32-54 56-74",
    len: 1,
    width: 7,
  },
  underline: {
    viewBox: "0 0 200 20",
    d: "M4 13c40-5 92-8 148-6 14 .4 28 1.6 44 3.4",
    len: 1,
    width: 4,
  },
  cross: {
    viewBox: "0 0 100 100",
    d: "M20 22 80 80M78 18 22 82",
    len: 1,
    width: 6,
  },
};

export function PenMark({
  kind = "circle",
  className,
  animate = true,
  delay = 0,
  duration,
}: {
  kind?: Kind;
  className?: string;
  animate?: boolean;
  delay?: number;
  duration?: number;
}) {
  const p = PATHS[kind];
  return (
    <svg
      aria-hidden
      viewBox={p.viewBox}
      preserveAspectRatio="none"
      className={cn("pointer-events-none overflow-visible", className)}
    >
      <path
        d={p.d}
        className={cn("pen-stroke", animate && "pen-draw")}
        pathLength={1}
        strokeWidth={p.width}
        style={
          {
            "--pen-len": p.len,
            "--pen-delay": `${delay}ms`,
            ...(duration ? { "--pen-dur": `${duration}ms` } : {}),
          } as React.CSSProperties
        }
      />
    </svg>
  );
}
