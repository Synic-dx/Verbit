"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { VerificationModal } from "@/components/VerificationModal";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { ArrowLeft, ArrowRight, Flag, ThumbsDown, ThumbsUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { AppHeader } from "@/components/app-header";
import { PenMark } from "@/components/pen-mark";
import { TOPICS } from "@/lib/topics";
import { cn } from "@/lib/utils";

type NormalQuestion = {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex?: number;
  explanation?: string;
  difficulty: number;
};

type RCQuestion = {
  id: string;
  topic: string;
  passage: string;
  passageTitle: string;
  questions: {
    text: string;
    options: string[];
    explanation: string;
  }[];
  difficulty: number;
};

type PJQuestion = {
  id: string;
  topic: string;
  pjSentences: string[];
  difficulty: number;
};

type Question = NormalQuestion | RCQuestion | PJQuestion;

type SubmitResponse = {
  correct: boolean;
  skipped?: boolean;
  newVerScore: number;
  percentile: number;
  correctIndex: number | null;
  correctIndices: (number | null)[];
  pjCorrectOrder: string | null;
  pjExplanation: string | null;
  calibrating: boolean;
  calibrationComplete: boolean;
  calibrationStep: number;
  calibrationTotal: number;
};

const isRC = (q: Question): q is RCQuestion =>
  "passage" in q && typeof q.passage === "string" && q.passage.length > 0;
const isPJ = (q: Question): q is PJQuestion =>
  "pjSentences" in q && Array.isArray(q.pjSentences) && q.pjSentences.length > 0;

/** Short instruction hint per topic so users know what to do. */
const TOPIC_HINTS: Record<string, string> = {
  "Reading Comprehension Sets": "Read the passage carefully, then answer the questions that follow.",
  "Conversation Sets": "Read the conversation carefully, then answer the questions that follow.",
  "Parajumbles": "Rearrange the sentences below into the correct logical order.",
  "Vocabulary Usage": "", // instruction is embedded in the question text by GPT
  "Paracompletions": "Choose the sentence that best completes the paragraph.",
  "Sentence Completions": "Fill in the blank(s) with the most appropriate word(s).",
  "Sentence Correction": "Identify the part of the sentence that contains an error, or choose the correct version.",
  "Idioms & Phrases": "", // instruction varies by format, embedded in question text
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function Generating({ longForm }: { longForm: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-raised p-8 shadow-card" aria-busy aria-live="polite">
      <p className="font-mono text-[12px] text-ink-3">
        {longForm ? "Writing a passage and six questions" : "Writing your next question"}
      </p>
      <div className="mt-6 space-y-3">
        {[92, 100, 84, 96, 60].map((w, i) => (
          <div
            key={i}
            className="ink-wait h-3 rounded bg-ink/10"
            style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
          />
        ))}
      </div>
      <div className="mt-8 grid gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="ink-wait flex items-center gap-3" style={{ animationDelay: `${300 + i * 100}ms` }}>
            <span className="h-6 w-6 rounded-full border border-line-strong" />
            <span className="h-3 w-2/5 rounded bg-ink/[0.07]" />
          </div>
        ))}
      </div>
    </div>
  );
}

type OptionState = "idle" | "selected" | "correct-picked" | "correct" | "wrong" | "dim";

function OptionRow({
  index,
  html,
  state,
  onClick,
  disabled,
}: {
  index: number;
  html: string;
  state: OptionState;
  onClick: () => void;
  disabled: boolean;
}) {
  const filled = state === "selected" || state === "correct-picked" || state === "wrong";
  const marked = state === "correct" || state === "correct-picked";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "selected"}
      className={cn(
        "group flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors disabled:cursor-default",
        state === "idle" && "hover:bg-ink/[0.04]",
        state === "selected" && "bg-ink/[0.05]"
      )}
    >
      <span className="relative mt-[-1px] grid h-7 w-7 shrink-0 place-items-center">
        <span
          className={cn(
            "grid h-6 w-6 place-items-center rounded-full border font-mono text-[11px] transition-colors",
            filled ? "border-ink bg-ink text-canvas" : "border-line-strong text-ink-2 group-hover:border-ink/40",
            state === "dim" && "opacity-60"
          )}
        >
          {LETTERS[index]}
        </span>
        {marked ? <PenMark kind="circle" className="absolute -inset-2 h-11 w-11" /> : null}
      </span>
      <span
        className={cn(
          "rich min-w-0 flex-1 pt-[3px] text-[15px] leading-relaxed",
          state === "wrong"
            ? "text-ink-3 line-through decoration-ink-3/60"
            : state === "dim"
              ? "text-ink-3"
              : "text-ink"
        )}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {marked ? (
        <span className="rise shrink-0 pt-1 font-mono text-[11px] text-pen-ink">
          {state === "correct-picked" ? "Correct" : "Answer"}
        </span>
      ) : state === "wrong" ? (
        <span className="rise shrink-0 pt-1 font-mono text-[11px] text-ink-3">Your pick</span>
      ) : null}
    </button>
  );
}

function optionState(submitted: boolean, correctIdx: number | null | undefined, picked: number | null, idx: number): OptionState {
  if (!submitted) return picked === idx ? "selected" : "idle";
  if (correctIdx === idx) return picked === idx ? "correct-picked" : "correct";
  if (picked === idx) return "wrong";
  return "dim";
}

function Explanation({ html }: { html: string }) {
  if (!html) return null;
  return (
    <div className="rise mt-3 rounded-lg bg-sunken/70 px-4 py-3">
      <p className="text-[12px] font-medium text-ink-3">Explanation</p>
      <div className="rich mt-1 text-[14px] leading-relaxed text-ink-2" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

export default function PracticePage() {
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [userEmail, setUserEmail] = useState("");
    // Like/Dislike state with netLikes
    const [liked, setLiked] = useState<boolean>(false);
    const [likeLoading, setLikeLoading] = useState<boolean>(false);
    const [disliked, setDisliked] = useState<boolean>(false);
    const [dislikeLoading, setDislikeLoading] = useState<boolean>(false);
    const [netLikes, setNetLikes] = useState<number>(0);
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();

  const topic = useMemo(() => decodeURIComponent(String(params.topic ?? "")), [params]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [rcAnswers, setRcAnswers] = useState<number[]>(Array(6).fill(-1));
  const [pjInput, setPjInput] = useState("");
  const [submitted, setSubmitted] = useState<SubmitResponse | null>(null);
  const [explanations, setExplanations] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [removing, setRemoving] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);
  const [reportValid, setReportValid] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationStep, setCalibrationStep] = useState(0);
  const [calibrationTotal, setCalibrationTotal] = useState(10);
  const [dailyUsed, setDailyUsed] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(0);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/auth/sign-in");
    }
    if (session?.user?.email) {
      setUserEmail(session.user.email);
      fetch("/api/user/me")
        .then(res => res.json())
        .then(data => {
          if (!data.isVerified) setShowVerifyModal(true);
        });
    }
  }, [status, router, session]);

  const handleVerify = async () => {
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, code: otp }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setShowVerifyModal(false);
        window.location.reload();
      } else {
        setOtpError(data.error || "Invalid code");
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResend = async () => {
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Could not resend code");
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const loadQuestion = useCallback(async () => {
    if (!TOPICS.includes(topic as any)) return;

    setLoading(true);
    setError(null);
    // setLikes(0) removed: no like count state
    setLiked(false);
    try {
      const res = await fetch(`/api/question?topic=${encodeURIComponent(topic)}`);
      if (!res.ok) {
        if (res.status === 429) {
          const errData = await res.json();
          setDailyUsed(errData.used ?? 0);
          setDailyLimit(errData.limit ?? 5);
          if (errData.upgradeRequired) {
            setShowPaywall(true);
          } else {
            setShowLimitModal(true);
          }
        } else {
          setError('Failed to load question. Please try again.');
        }
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
        setError('No question data received.');
        setLoading(false);
        return;
      }
      setQuestion(data);
      setSelected(null);
      setRcAnswers(Array(6).fill(-1));
      setPjInput("");
      setSubmitted(null);
      setExplanations([]);
      setReportFeedback(null);
      setReportValid(false);
      setCalibrating(data.calibrating ?? false);
      setCalibrationStep(data.calibrationStep ?? 0);
      setCalibrationTotal(data.calibrationTotal ?? 10);
      if (data.dailyUsed !== undefined) {
        setDailyUsed(data.dailyUsed);
        setDailyLimit(data.dailyLimit ?? 5);
      }
      setStartTime(Date.now());
      // Fetch like/dislike toggled state and netLikes for this question
      if (data.id) {
        try {
          const likeRes = await fetch(`/api/question/${data.id}/like`, { method: 'GET' });
          if (likeRes.ok) {
            const likeData = await likeRes.json();
            setLiked(likeData.liked ?? false);
            setNetLikes(typeof likeData.netLikes === 'number' ? likeData.netLikes : 0);
          }
        } catch {}
        try {
          const dislikeRes = await fetch(`/api/question/${data.id}/dislike`, { method: 'GET' });
          if (dislikeRes.ok) {
            const dislikeData = await dislikeRes.json();
            setDisliked(dislikeData.disliked ?? false);
            if (typeof dislikeData.netLikes === 'number') setNetLikes(dislikeData.netLikes);
          }
        } catch {}
      }
      setLoading(false);
    } catch (err) {
      setError('Error loading question. Please try again.');
      setLoading(false);
    }
  }, [topic]);

  useEffect(() => {
    loadQuestion();
  }, [loadQuestion]);

  const handleSubmit = async () => {
    if (!question) return;

    const timeTaken = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    const answer = isRC(question)
      ? rcAnswers
      : isPJ(question)
      ? typeof pjInput === "string"
        ? pjInput.replace(/\s+/g, "").toUpperCase()
        : pjInput
      : selected;

    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: question.id,
        topic,
        answer,
        timeTaken,
      }),
    });

    if (!res.ok) return;

    const data = (await res.json()) as SubmitResponse;
    setSubmitted(data);
    setCalibrating(data.calibrating);
    setCalibrationStep(data.calibrationStep);

    if (isRC(question)) {
      setExplanations(question.questions.map((q) => q.explanation));
    } else if (!isPJ(question)) {
      setExplanations([question.explanation ?? ""]);
    }
  };

  const handleSkip = async () => {
    if (!question) return;

    const timeTaken = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: question.id,
        topic,
        answer: null,
        timeTaken,
        skip: true,
      }),
    });

    if (!res.ok) return;

    const data = (await res.json()) as SubmitResponse;
    setSubmitted(data);
    setCalibrating(data.calibrating);
    setCalibrationStep(data.calibrationStep);

    if (isRC(question)) {
      setExplanations(question.questions.map((q) => q.explanation));
    } else if (!isPJ(question)) {
      setExplanations([question.explanation ?? ""]);
    }
  };

  const removeBadQuestion = async (reason: string) => {
    if (!question) return;
    setShowReportModal(false);
    setRemoving(true);
    const res = await fetch(`/api/question/${question.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      const data = await res.json();
      setReportFeedback(data.analysis ?? "Question removed.");
      setReportValid(data.valid === true);
    } else {
      loadQuestion();
    }
    setRemoving(false);
  };

  const toggleDislike = async () => {
    if (!question || dislikeLoading) return;
    setDislikeLoading(true);
    if (!disliked) {
      const res = await fetch(`/api/question/${question.id}/dislike`, { method: "POST" });
      if (res.ok) {
        setDisliked(true);
        setLiked(false);
        const data = await res.json();
        if (typeof data.netLikes === "number") setNetLikes(data.netLikes);
        else if (typeof data.delta === "number") setNetLikes((prev) => prev + data.delta);
        else setNetLikes((prev) => prev - 1);
      } else {
        setDisliked(true);
        setLiked(false);
        setNetLikes((prev) => prev - 1);
      }
    } else {
      const res = await fetch(`/api/question/${question.id}/dislike`, { method: "DELETE" });
      if (res.ok) {
        setDisliked(false);
        const data = await res.json();
        if (typeof data.netLikes === "number") setNetLikes(data.netLikes);
        else setNetLikes((prev) => prev + 1);
      } else {
        setDisliked(false);
        setNetLikes((prev) => prev + 1);
      }
    }
    setDislikeLoading(false);
  };

  const toggleLike = async () => {
    if (!question || likeLoading) return;
    setLikeLoading(true);
    if (!liked) {
      const res = await fetch(`/api/question/${question.id}/like`, { method: "POST" });
      if (res.ok) {
        setLiked(true);
        setDisliked(false);
        const data = await res.json();
        if (typeof data.netLikes === "number") setNetLikes(data.netLikes);
        else setNetLikes((prev) => prev + 1);
      }
    } else {
      const res = await fetch(`/api/question/${question.id}/like`, { method: "DELETE" });
      if (res.ok) {
        setLiked(false);
        const data = await res.json();
        if (typeof data.netLikes === "number") setNetLikes(data.netLikes);
        else setNetLikes((prev) => prev - 1);
      }
    }
    setLikeLoading(false);
  };

  const isLongForm = topic === "Reading Comprehension Sets" || topic === "Conversation Sets";

  const actions = !submitted ? (
    <div className="flex items-center justify-end gap-2">
      <Button variant="ghost" onClick={handleSkip}>
        Skip
      </Button>
      <Button onClick={handleSubmit}>Submit</Button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1" aria-label="Rate this question">
        <button
          aria-label="Dislike question"
          aria-pressed={disliked}
          className={cn(
            "grid h-9 w-9 place-items-center rounded-lg transition-colors hover:bg-ink/5",
            disliked ? "text-ink" : "text-ink-3"
          )}
          disabled={dislikeLoading}
          onClick={toggleDislike}
        >
          <ThumbsDown size={16} strokeWidth={1.5} fill={disliked ? "currentColor" : "none"} />
        </button>
        <span className="min-w-[3ch] text-center font-mono text-[12px] text-ink-2 tnum select-none">{netLikes}</span>
        <button
          aria-label="Like question"
          aria-pressed={liked}
          className={cn(
            "grid h-9 w-9 place-items-center rounded-lg transition-colors hover:bg-ink/5",
            liked ? "text-ink" : "text-ink-3"
          )}
          disabled={likeLoading}
          onClick={toggleLike}
        >
          <ThumbsUp size={16} strokeWidth={1.5} fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <Button onClick={loadQuestion}>
        Next question
        <ArrowRight size={16} strokeWidth={1.5} />
      </Button>
    </div>
  );

  if (!session?.user) {
    return <div className="min-h-screen" />;
  }
  if (showVerifyModal) {
    return (
      <div className="min-h-screen">
        <VerificationModal
          open={showVerifyModal}
          onVerify={handleVerify}
          onResend={handleResend}
          loading={otpLoading}
          otp={otp}
          setOtp={setOtp}
          error={otpError}
        />
      </div>
    );
  }

  if (!TOPICS.includes(topic as any)) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <div className="mx-auto max-w-lg px-6 py-16">
          <h1 className="font-serif text-3xl text-ink">Unknown topic</h1>
          <p className="mt-3 text-ink-2">This topic does not exist. Choose one from the dashboard.</p>
          <Button asChild className="mt-6" variant="secondary">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const statusLine = submitted
    ? submitted.skipped
      ? { text: "Skipped", dot: "bg-ink-3" }
      : submitted.correct
        ? { text: "Correct", dot: "bg-good" }
        : { text: "Incorrect", dot: "bg-bad" }
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />

      <div className="border-b border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <ArrowLeft size={16} strokeWidth={1.5} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-[24px] leading-tight text-ink">{topic}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-ink-3 tnum">
                {calibrating ? (
                  <span className="flex items-center gap-2">
                    <span className="text-warn">Calibration {calibrationStep}/{calibrationTotal}</span>
                    <span className="flex gap-1" aria-hidden>
                      {Array.from({ length: calibrationTotal }).map((_, i) => (
                        <span
                          key={i}
                          className={cn("h-2 w-2 rounded-full border", i < calibrationStep ? "border-warn bg-warn" : "border-line-strong")}
                        />
                      ))}
                    </span>
                  </span>
                ) : null}
                {dailyLimit > 0 && isLongForm ? <span>Sets today {dailyUsed}/{dailyLimit}</span> : null}
                {dailyLimit > 0 && topic === "Parajumbles" ? <span>Today {dailyUsed}/{dailyLimit}</span> : null}
                {question && !loading ? <span>Difficulty {question.difficulty.toFixed(0)}</span> : null}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {statusLine ? (
              <span className="rise inline-flex items-center gap-2 text-[13px] text-ink">
                <span className={cn("h-1.5 w-1.5 rounded-full", statusLine.dot)} />
                {statusLine.text}
              </span>
            ) : null}
            {question && !loading ? (
              <button
                className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 transition-colors hover:text-ink"
                onClick={() => {
                  setReportReason("");
                  setShowReportModal(true);
                }}
                disabled={removing}
              >
                <Flag size={14} strokeWidth={1.5} />
                {removing ? "Reporting…" : "Report question"}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 py-8">
        {error ? (
          <div className="rounded-2xl border border-bad/30 bg-bad/[0.05] p-8">
            <p className="text-ink">{error}</p>
            <Button className="mt-4" variant="secondary" size="sm" onClick={loadQuestion}>
              Try again
            </Button>
          </div>
        ) : loading || !question ? (
          <div className="mx-auto max-w-[760px]">
            <Generating longForm={isLongForm} />
          </div>
        ) : isRC(question) ? (
          <div className="grid gap-6 lg:h-[calc(100svh-200px)] lg:min-h-[560px] lg:grid-cols-2">
            <article className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-card">
              <header className="border-b border-line px-8 py-5">
                <p className="font-mono text-[11px] text-ink-3">
                  {topic === "Conversation Sets" ? "Conversation" : "Passage"}
                </p>
                <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink text-balance">
                  {question.passageTitle}
                </h2>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
                <div
                  className="prose-passage rich max-w-[68ch]"
                  dangerouslySetInnerHTML={{
                    __html: question.passage.includes("<p>") || question.passage.includes("<div>")
                      ? question.passage
                      : question.passage
                          .split(/(?:\s*<br\s*\/?>\s*)+|\n{2,}/)
                          .map((para) => para.trim())
                          .filter(Boolean)
                          .map((para) => `<p>${para.replace(/\n/g, " ")}</p>`)
                          .join(""),
                  }}
                />
              </div>
            </article>

            <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-card">
              <header className="flex items-center justify-between border-b border-line px-6 py-5">
                <h2 className="text-[15px] font-medium text-ink">Questions</h2>
                <span className="font-mono text-[11px] text-ink-3 tnum">
                  {rcAnswers.filter((a) => a >= 0).length}/{question.questions.length} answered
                </span>
              </header>
              <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 py-6">
                {question.questions.map((q, index) => (
                  <div key={q.text} className="space-y-3">
                    <p className="flex gap-3 text-[15px] leading-relaxed text-ink">
                      <span className="pt-px font-mono text-[12px] text-ink-3 tnum">{String(index + 1).padStart(2, "0")}</span>
                      <span className="rich" dangerouslySetInnerHTML={{ __html: q.text }} />
                    </p>
                    <div className="grid gap-0.5 pl-6">
                      {q.options.map((opt, optIndex) => (
                        <OptionRow
                          key={opt + "-" + optIndex}
                          index={optIndex}
                          html={opt}
                          state={optionState(
                            Boolean(submitted),
                            submitted?.correctIndices[index],
                            rcAnswers[index] >= 0 ? rcAnswers[index] : null,
                            optIndex
                          )}
                          onClick={() => {
                            const next = [...rcAnswers];
                            next[index] = optIndex;
                            setRcAnswers(next);
                          }}
                          disabled={Boolean(submitted)}
                        />
                      ))}
                    </div>
                    {submitted ? (
                      <div className="pl-6">
                        <Explanation html={q.explanation} />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
              <footer className="border-t border-line px-6 py-4">{actions}</footer>
            </section>
          </div>
        ) : isPJ(question) ? (
          <div className="mx-auto max-w-[760px] rounded-2xl border border-line bg-raised p-8 shadow-card">
            <p className="text-[13px] text-ink-3">{TOPIC_HINTS["Parajumbles"]}</p>
            <ol className="mt-6 space-y-4">
              {question.pjSentences.map((sentence, index) => (
                <li key={sentence} className="grid grid-cols-[28px_1fr] gap-3">
                  <span className="grid h-6 w-6 place-items-center rounded-full border border-line-strong font-mono text-[11px] text-ink-2">
                    {LETTERS[index]}
                  </span>
                  <span className="rich font-serif text-[18px] leading-relaxed text-ink" dangerouslySetInnerHTML={{ __html: sentence }} />
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <label htmlFor="pj-order" className="text-[13px] font-medium text-ink-2">
                Your order
              </label>
              <Input
                id="pj-order"
                placeholder="B D A C"
                value={pjInput}
                onChange={(event) => setPjInput(event.target.value)}
                disabled={Boolean(submitted)}
                className={cn(
                  "mt-2 h-12 font-mono text-lg tracking-[0.3em] uppercase",
                  submitted && (submitted.correct ? "border-good text-good" : "border-bad/60 text-ink-3 line-through")
                )}
              />
            </div>
            {submitted && submitted.pjCorrectOrder ? (
              <div className="rise mt-6 rounded-lg bg-sunken/70 px-4 py-4">
                <p className="text-[12px] font-medium text-ink-3">Correct order</p>
                <p className="relative mt-1 inline-block font-mono text-xl tracking-[0.3em] text-ink">
                  {submitted.pjCorrectOrder.split("").join(" ")}
                  <PenMark kind="underline" className="absolute -bottom-2 left-0 h-2 w-full" />
                </p>
                {submitted.pjExplanation ? (
                  <p className="mt-4 text-[14px] leading-relaxed text-ink-2">{submitted.pjExplanation}</p>
                ) : null}
              </div>
            ) : null}
            <div className="mt-8 border-t border-line pt-6">{actions}</div>
          </div>
        ) : (
          <div className="mx-auto max-w-[760px] rounded-2xl border border-line bg-raised p-8 shadow-card">
            {TOPIC_HINTS[topic] ? <p className="text-[13px] text-ink-3">{TOPIC_HINTS[topic]}</p> : null}
            <p
              className="rich mt-3 font-serif text-[21px] leading-[1.5] text-ink text-pretty"
              dangerouslySetInnerHTML={{ __html: question.question }}
            />
            <div className="mt-6 grid gap-0.5">
              {question.options.map((option, index) => (
                <OptionRow
                  key={option + "-" + index}
                  index={index}
                  html={option}
                  state={optionState(Boolean(submitted), submitted?.correctIndex, selected, index)}
                  onClick={() => setSelected(index)}
                  disabled={Boolean(submitted)}
                />
              ))}
            </div>
            {submitted ? <Explanation html={explanations[0]} /> : null}
            <div className="mt-8 border-t border-line pt-6">{actions}</div>
          </div>
        )}

        {submitted ? (
          <div
            className={cn(
              "rise mt-6 grid grid-cols-2 gap-6 rounded-2xl border border-line px-6 py-5 sm:grid-cols-3",
              !isRC(question as Question) && "mx-auto max-w-[760px]"
            )}
          >
            <div>
              <p className="text-[13px] text-ink-3">Question difficulty</p>
              <p className="mt-1 font-mono text-[22px] text-ink tnum">{question?.difficulty.toFixed(1)}</p>
            </div>
            {submitted.calibrating ? (
              <div>
                <p className="text-[13px] text-ink-3">Calibration</p>
                <p className="mt-1 font-mono text-[22px] text-warn tnum">
                  {submitted.calibrationStep}/{submitted.calibrationTotal}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[13px] text-ink-3">
                  {submitted.calibrationComplete ? "Calibration complete, your VerScore" : "Your VerScore"}
                </p>
                <p className="relative mt-1 inline-block font-mono text-[22px] text-ink tnum">
                  {submitted.newVerScore.toFixed(1)}
                  {submitted.calibrationComplete || submitted.correct ? (
                    <PenMark kind="underline" className="absolute -bottom-1.5 left-0 h-2 w-full" delay={200} />
                  ) : null}
                </p>
              </div>
            )}
            {!submitted.calibrating ? (
              <div>
                <p className="text-[13px] text-ink-3">Percentile</p>
                <p className="mt-1 font-mono text-[22px] text-ink tnum">{submitted.percentile.toFixed(1)}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {reportFeedback ? (
          <div
            className={cn(
              "rise mt-6 rounded-2xl border p-6",
              reportValid ? "border-line" : "border-bad/30",
              !(question && isRC(question)) && "mx-auto max-w-[760px]"
            )}
          >
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-ink">
              <span className={cn("h-1.5 w-1.5 rounded-full", reportValid ? "bg-good" : "bg-bad")} />
              {reportValid ? "Question checked and kept" : "Report accepted"}
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{reportFeedback}</p>
            <p className="mt-2 text-[13px] text-ink-3">
              {reportValid
                ? "A second model reviewed this question and found it correct, so it stays in the bank"
                : "The question is removed and future questions will avoid this mistake"}
            </p>
            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={loadQuestion}>
                Next question
                <ArrowRight size={14} strokeWidth={1.5} />
              </Button>
            </div>
          </div>
        ) : null}
      </main>

      <Modal open={showReportModal} onClose={() => setShowReportModal(false)} label="Report question">
        <h3 className="font-serif text-2xl text-ink">What is wrong with it?</h3>
        <p className="mt-2 text-[13px] text-ink-3">
          A second model reviews every report. Valid ones remove the question
        </p>
        <textarea
          className="mt-4 w-full resize-none rounded-lg border border-line-strong bg-canvas p-3 text-sm text-ink placeholder:text-ink-3 transition-colors focus-visible:border-ink focus-visible:outline-none"
          rows={4}
          placeholder={
            question && (isRC(question) || topic === "Conversation Sets")
              ? "Q3: two options are both correct"
              : "No option is correct, the question repeats…"
          }
          value={reportReason}
          onChange={(e) => setReportReason(e.target.value)}
          autoFocus
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowReportModal(false)}>
            Cancel
          </Button>
          <Button disabled={!reportReason.trim()} onClick={() => removeBadQuestion(reportReason.trim())}>
            Send report
          </Button>
        </div>
      </Modal>

      <Modal open={showPaywall} label="Pro topic">
        <p className="font-mono text-[12px] text-ink-3">Verbit Pro</p>
        <h3 className="mt-2 font-serif text-2xl text-ink">{topic} is a Pro topic</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
          Pro unlocks Parajumbles, Reading Comprehension Sets and Conversation Sets, from ₹249 a month.
        </p>
        <div className="mt-6 grid gap-2">
          <Button asChild className="w-full">
            <Link href="/subscribe">See plans</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </Modal>

      <Modal open={showLimitModal} label="Daily limit reached">
        <h3 className="font-serif text-2xl text-ink">That is today’s limit</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
          You have used all <span className="font-mono text-ink tnum">{dailyLimit}</span>{" "}
          {topic === "Parajumbles" ? "Parajumbles" : `${topic}`} for today. The count resets at{" "}
          <span className="text-ink">12:00 AM IST</span>.
        </p>
        <div className="mt-6 flex justify-end">
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </Modal>
    </div>
  );
}
