"use client";

import * as React from "react";
import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PenMark } from "@/components/pen-mark";
import { VerificationModal } from "@/components/VerificationModal";

export default function SignInPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [loading, setLoading] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationPassword, setVerificationPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationLoading, setVerificationLoading] = useState(false);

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

  const switchMode = (target: "sign-in" | "sign-up") => {
    setMode(target);
  };

  const closeVerification = () => {
    setShowVerification(false);
    setOtp("");
    setVerificationError("");
  };

  const handleVerify = async () => {
    setVerificationLoading(true);
    setVerificationError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationEmail, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerificationError(data.error ?? "Verification failed.");
        setVerificationLoading(false);
        return;
      }
      toast.success("Email verified, signing you in");
      const result = await signIn("credentials", {
        email: verificationEmail,
        password: verificationPassword,
        redirect: false,
      });
      if (result?.error) {
        toast.error("Sign-in failed after verification.");
        setVerificationLoading(false);
        return;
      }
      window.location.href = "/dashboard";
    } catch (err) {
      setVerificationError("Network error. Please try again.");
    }
    setVerificationLoading(false);
  };

  const handleResend = async () => {
    setVerificationLoading(true);
    setVerificationError("");
    try {
      const res = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerificationError(data.error ?? "Failed to resend code.");
        if (res.status === 429) {
          // If the server says wait, we can try to parse the seconds or just set a generic timeout.
          // The error string is "Please wait X seconds...". We'll just rely on the error string displaying.
        }
      } else {
        toast.success(data.message || "Verification code resent.");
        setResendTimer(120);
        setResendDisabled(true);
      }
    } catch (err) {
      setVerificationError("Network error. Please try again.");
    }
    setVerificationLoading(false);
  };

  const handleCredentials = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    // client-side email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Enter a valid email address");
      setLoading(false);
      return;
    }

    /* ── sign-up ──────────────────────────────────────────────── */
    if (mode === "sign-up") {
      // client-side: passwords must match
      if (password !== confirmPassword) {
        toast.error("Passwords do not match");
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast.error("Password needs at least 6 characters");
        setLoading(false);
        return;
      }

      // check if account already exists
      try {
        const check = await fetch("/api/auth/check-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const { exists } = await check.json();
        if (exists) {
          toast.error("An account with this email already exists", {
            action: {
              label: "Sign in",
              onClick: () => switchMode("sign-in"),
            },
          });
          setLoading(false);
          return;
        }
      } catch {
        // network error — fall through and let register endpoint handle it
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "Unable to register.");
        setLoading(false);
        return;
      }

      setVerificationEmail(email);
      setVerificationPassword(password);
      setShowVerification(true);
      setResendTimer(120); // Initial block for 2 mins upon signup 
      setResendDisabled(true);
      setLoading(false);
      return; // Wait for verification
    }

    /* ── sign-in ──────────────────────────────────────────────── */
    if (mode === "sign-in") {
      // check if account exists before attempting login
      try {
        const check = await fetch("/api/auth/check-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const { exists } = await check.json();
        if (!exists) {
          toast.error("No account found with this email", {
            action: {
              label: "Sign up",
              onClick: () => switchMode("sign-up"),
            },
          });
          setLoading(false);
          return;
        }
      } catch {
        // network error — let signIn handle it
      }
    }

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      toast.error("Wrong email or password");
      setLoading(false);
      return;
    }

    // Successful sign-in — redirect
    window.location.href = "/dashboard";
  };

  return (
    <div className="flex min-h-screen flex-col">
      <VerificationModal
        open={showVerification}
        otp={otp}
        setOtp={setOtp}
        loading={verificationLoading}
        error={verificationError}
        onVerify={handleVerify}
        onResend={handleResend}
        onClose={closeVerification}
        resendDisabled={resendDisabled}
        resendTimer={resendTimer}
      />
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="px-2 text-sm text-ink-2 transition-colors hover:text-ink">
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1240px] flex-1 items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:gap-24">
        <div className="rise max-w-md">
          <h1 className="font-serif text-[44px] leading-[1.05] tracking-[-0.02em] text-ink">
            {mode === "sign-in" ? (
              "Sign in to Verbit"
            ) : (
              <>
                Start your{" "}
                <span className="relative inline-block">
                  calibration
                  <PenMark kind="underline" className="absolute -bottom-2 left-0 h-3 w-full" delay={300} />
                </span>
              </>
            )}
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-2">
            {mode === "sign-in"
              ? "Pick up where you left off. Your VerScore for every topic is waiting."
              : "A short calibration in each topic sets your starting VerScore. After that, every question is pitched to your level."}
          </p>
          <dl className="mt-10 hidden grid-cols-3 gap-6 border-t border-line pt-6 lg:grid">
            <div>
              <dt className="text-[13px] text-ink-3">Topics</dt>
              <dd className="mt-1 font-mono text-[22px] text-ink tnum">8</dd>
            </div>
            <div>
              <dt className="text-[13px] text-ink-3">Official PYQs</dt>
              <dd className="mt-1 font-mono text-[22px] text-ink tnum">274</dd>
            </div>
            <div>
              <dt className="text-[13px] text-ink-3">VerScore range</dt>
              <dd className="mt-1 font-mono text-[22px] text-ink tnum">0–100</dd>
            </div>
          </dl>
        </div>

        <div className="rise w-full max-w-md justify-self-center lg:justify-self-end" style={{ ["--rise-delay" as string]: "80ms" }}>
          <div className="rounded-2xl border border-line bg-raised p-8 shadow-float">
            <div className="grid grid-cols-2 rounded-lg border border-line p-0.5 text-[13px]" role="tablist">
              {(["sign-in", "sign-up"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={
                    "h-8 rounded-md transition-colors " +
                    (mode === m ? "bg-canvas text-ink" : "text-ink-3 hover:text-ink")
                  }
                >
                  {m === "sign-in" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            <Button
              variant="secondary"
              className="mt-6 w-full"
              onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.4-.2-2.1H12v4h6c-.1 1-.8 2.5-2.3 3.5v2.9h3.7c2.1-2 3.2-4.9 3.2-8.3z" />
                <path fill="#34A853" d="M12 23c3 0 5.6-1 7.4-2.7l-3.7-2.9c-1 .7-2.3 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2v3c1.9 3.7 5.7 6 10 6z" />
                <path fill="#FBBC05" d="M5.8 14c-.2-.7-.4-1.4-.4-2s.1-1.4.4-2V7H2C1.4 8.6 1 10.3 1 12s.4 3.4 1 5l3.8-3z" />
                <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.6 2.1 15 1 12 1 7.7 1 3.9 3.4 2 7l3.8 3c.9-2.7 3.3-4.6 6.2-4.6z" />
              </svg>
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3 text-[12px] text-ink-3">
              <span className="h-px flex-1 bg-line" />
              or with email
              <span className="h-px flex-1 bg-line" />
            </div>

            <form className="space-y-4" onSubmit={handleCredentials}>
              {mode === "sign-up" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" autoComplete="name" required />
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                  required
                  minLength={6}
                />
              </div>
              {mode === "sign-up" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                  />
                </div>
              ) : null}
              <Button type="submit" disabled={loading} className="mt-2 w-full">
                {loading ? "Checking…" : mode === "sign-in" ? "Sign in" : "Create account"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
