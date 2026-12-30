"use client";

import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

interface VerificationModalProps {
  open: boolean;
  onVerify: () => void;
  onResend: () => void;
  onClose?: () => void;
  loading: boolean;
  otp: string;
  setOtp: (value: string) => void;
  error?: string;
  resendDisabled?: boolean;
  resendTimer?: number;
}

export function VerificationModal({
  open,
  onVerify,
  onResend,
  onClose,
  loading,
  otp,
  setOtp,
  error,
  resendDisabled,
  resendTimer,
}: VerificationModalProps) {
  return (
    <Modal open={open} onClose={onClose} label="Verify your email" className="max-w-sm">
      <h2 className="font-serif text-2xl text-ink">Check your email</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">
        We sent a 6-digit code to your inbox. Enter it to verify your account.
      </p>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (otp) onVerify();
        }}
      >
        <input
          className="h-14 w-full rounded-lg border border-line-strong bg-canvas text-center font-mono text-2xl tracking-[0.5em] text-ink tnum placeholder:text-ink-3/50 transition-colors focus-visible:border-ink focus-visible:outline-none"
          placeholder="······"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          maxLength={6}
          disabled={loading}
          autoFocus
          aria-label="Verification code"
        />
        {error ? <p className="mt-3 text-sm text-bad">{error}</p> : null}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            className="text-sm text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink disabled:no-underline disabled:opacity-50"
            onClick={onResend}
            disabled={loading || resendDisabled}
          >
            {resendDisabled && resendTimer && resendTimer > 0 ? (
              <span className="tnum">Resend in {resendTimer}s</span>
            ) : (
              "Resend code"
            )}
          </button>
          <Button type="submit" disabled={loading || !otp}>
            {loading ? "Verifying…" : "Verify"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
