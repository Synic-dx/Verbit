"use client";
import * as React from "react";
import { useEffect, useState } from "react";
import type { Announcement } from "@/components/announcement-board";
import SuggestionBox from "@/app/dashboard/suggestion-box";
import ScoreGrid, { ViewMode } from "@/app/dashboard/score-grid";
import { AppHeader } from "@/components/app-header";
import { verScoreToPercentile } from "@/lib/scoring";
import { TOPICS } from "@/lib/topics";
import { VerificationModal } from "@/components/VerificationModal";

function Updates() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/announcements")
      .then((res) => res.json())
      .then((data) => setAnnouncements(data.announcements || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="ink-wait space-y-2">
            <div className="h-3 w-11/12 rounded bg-ink/10" />
            <div className="h-2.5 w-1/3 rounded bg-ink/[0.07]" />
          </div>
        ))}
      </div>
    );
  }
  if (!announcements.length) return <p className="text-sm text-ink-3">No updates yet</p>;
  return (
    <ol className="max-h-72 space-y-4 overflow-y-auto pr-1">
      {announcements.slice(0, 10).map((a, i) => (
        <li key={i} className="grid grid-cols-[6px_1fr] gap-3">
          <span className={i === 0 ? "mt-[7px] h-1.5 w-1.5 rounded-full bg-pen" : "mt-[7px] h-1.5 w-1.5 rounded-full bg-ink/20"} />
          <div>
            <p className="text-sm leading-relaxed text-ink">{a.message}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-3 tnum">
              {new Date(a.time).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-ink-3">{label}</p>
      <p className="mt-2 truncate font-mono text-[28px] leading-none text-ink tnum">{value}</p>
      {note ? <p className="mt-2 truncate text-[13px] text-ink-2">{note}</p> : null}
    </div>
  );
}

export default function DashboardClient({ isAdmin, scoreMap, calibrationMap, isVerified, email }: {
  isAdmin: boolean;
  scoreMap: Map<string, number>;
  calibrationMap: Map<string, { calibrated: boolean; calibrationAttempts: number }>;
  isVerified: boolean;
  email: string;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>("verscore");
  const [showVerification, setShowVerification] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [resendTimer, setResendTimer] = useState(0);
  const [resendDisabled, setResendDisabled] = useState(false);

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else {
      setResendDisabled(false);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const closeVerification = () => {
    setShowVerification(false);
    setOtp("");
    setError("");
  };

  const handleAction = (e: React.MouseEvent) => {
    if (!isVerified) {
      e.preventDefault();
      setShowVerification(true);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Verification failed.");
        setLoading(false);
        return;
      }
      window.location.reload(); // Reload to get updated verified status from server
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  const handleResend = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to resend.");
      } else {
        const data = await res.json();
        setError("");
        alert(data.message || "Verification code resent.");
        setResendTimer(120);
        setResendDisabled(true);
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  const items = TOPICS.map((topic) => {
    const cal = calibrationMap.get(topic);
    return {
      topic,
      verScore: scoreMap.get(topic) ?? 0,
      calibrated: cal?.calibrated ?? false,
      calibrationAttempts: cal?.calibrationAttempts ?? 0,
    };
  });
  const calibrated = items.filter((i) => i.calibrated);
  const avg = calibrated.length
    ? calibrated.reduce((sum, i) => sum + i.verScore, 0) / calibrated.length
    : null;
  const best = calibrated.length
    ? calibrated.reduce((a, b) => (b.verScore > a.verScore ? b : a))
    : null;
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="flex min-h-screen flex-col">
      <VerificationModal
        open={showVerification}
        otp={otp}
        setOtp={setOtp}
        loading={loading}
        error={error}
        onVerify={handleVerify}
        onResend={handleResend}
        onClose={closeVerification}
        resendDisabled={resendDisabled}
        resendTimer={resendTimer}
      />
      <AppHeader isAdmin={isAdmin} />
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 pb-16 pt-10">
        <div className="rise flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[12px] text-ink-3">{today}</p>
            <h1 className="mt-2 font-serif text-[40px] leading-[1.05] tracking-[-0.015em] text-ink">
              Your verbal profile
            </h1>
          </div>
          {!isVerified ? (
            <button
              onClick={() => setShowVerification(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-warn/40 px-3 py-2 text-[13px] text-warn transition-colors hover:bg-warn/[0.06]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-warn" />
              Verify your email to start practising
            </button>
          ) : null}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-line py-6 md:grid-cols-4">
          <Stat
            label="Average VerScore"
            value={avg !== null ? avg.toFixed(1) : "—"}
            note={avg !== null ? `${verScoreToPercentile(avg).toFixed(1)}%ile across calibrated topics` : "Calibrate a topic to see it"}
          />
          <Stat label="Topics calibrated" value={<>{calibrated.length}<span className="text-ink-3">/{items.length}</span></>} />
          <Stat
            label="Strongest topic"
            value={best ? best.verScore.toFixed(1) : "—"}
            note={best ? best.topic : undefined}
          />
          <Stat
            label="Still calibrating"
            value={items.filter((i) => !i.calibrated && i.calibrationAttempts > 0).length}
            note="Topics with calibration under way"
          />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <ScoreGrid items={items} viewMode={viewMode} setViewMode={setViewMode} onAction={handleAction} />

          <aside className="space-y-8">
            <section aria-labelledby="updates-title">
              <h2 id="updates-title" className="mb-4 text-[15px] font-medium text-ink">
                Updates
              </h2>
              <Updates />
            </section>
            <section aria-labelledby="suggest-title" className="border-t border-line pt-8">
              <h2 id="suggest-title" className="text-[15px] font-medium text-ink">
                Suggest a fix
              </h2>
              <p className="mb-4 mt-1 text-[13px] leading-relaxed text-ink-3">
                Spotted a bug or want a feature? It goes straight to the developer
              </p>
              <SuggestionBox />
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
