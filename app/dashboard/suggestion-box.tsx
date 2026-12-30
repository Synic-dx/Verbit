"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SuggestionBox() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const handleSubmit = async () => {
    if (!message.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim() }),
      });
      if (res.ok) {
        setStatus("sent");
        setMessage("");
        setTimeout(() => setStatus("idle"), 3000);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <textarea
        rows={3}
        className="w-full resize-none rounded-lg border border-line-strong bg-raised px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-3 transition-colors hover:border-ink/30 focus-visible:border-ink focus-visible:outline-none"
        placeholder="Describe the issue or idea"
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          if (status === "error") setStatus("idle");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            handleSubmit();
          }
        }}
        maxLength={2000}
        disabled={status === "sending"}
        aria-label="Suggestion"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-ink-3">
          {status === "error" ? (
            <span className="text-bad">Could not send, try again</span>
          ) : (
            <>
              <kbd className="rounded border border-line-strong px-1">Ctrl</kbd>{" "}
              <kbd className="rounded border border-line-strong px-1">Enter</kbd>
            </>
          )}
        </span>
        <Button type="submit" size="sm" variant="secondary" disabled={!message.trim() || status === "sending"}>
          {status === "sending" ? (
            "Sending…"
          ) : status === "sent" ? (
            <>
              <Check size={14} strokeWidth={1.5} /> Sent
            </>
          ) : (
            "Send"
          )}
        </Button>
      </div>
    </form>
  );
}
