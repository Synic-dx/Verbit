"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/app-header";
import { PenMark } from "@/components/pen-mark";
import { cn } from "@/lib/utils";

declare global {
  interface Window { Razorpay: any; }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PLANS = [
  {
    id: "pro" as const,
    name: "Pro",
    price: 249,
    original: 349,
    features: [
      { label: "Parajumbles", detail: "20 questions/day" },
      { label: "Reading Comprehension Sets", detail: "5 sets/day" },
      { label: "Conversation Sets", detail: "5 sets/day" },
      { label: "Free topics", detail: "30 questions/day each" },
      { label: "Full analytics history", detail: "All-time performance charts" },
    ],
  },
  {
    id: "cracker" as const,
    name: "Cracker",
    price: 449,
    original: 649,
    badge: "Best for serious prep",
    features: [
      { label: "Parajumbles", detail: "30 questions/day" },
      { label: "Reading Comprehension Sets", detail: "8 sets/day" },
      { label: "Conversation Sets", detail: "8 sets/day" },
      { label: "Free topics", detail: "Unlimited" },
      { label: "Full analytics history", detail: "All-time performance charts" },
      { label: "Mock test mode", detail: "Timed 40-min VA section" },
      { label: "Weak-topic drill recommendations", detail: "A study plan built from your lowest VerScores" },
    ],
  },
];

export default function SubscribePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState<"pro" | "cracker" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async (tier: "pro" | "cracker") => {
    setLoading(tier);
    setError(null);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError("The payment window did not load. Check your connection and try again");
        setLoading(null);
        return;
      }

      const res = await fetch("/api/subscription/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Could not initiate subscription.");
        setLoading(null);
        return;
      }

      const options = {
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "Verbit",
        description: `Verbit ${tier === "cracker" ? "Cracker" : "Pro"} — Monthly`,
        currency: "INR",
        prefill: {
          name: session?.user?.name ?? "",
          email: session?.user?.email ?? "",
        },
        theme: { color: "#1c1b18" },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_subscription_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/subscription/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...response, tier }),
          });

          if (verifyRes.ok) {
            router.push("/dashboard?subscribed=1");
          } else {
            setError("We could not verify the payment. Write to shinjan1280@gmail.com and it will be sorted");
            setLoading(null);
          }
        },
        modal: { ondismiss: () => setLoading(null) },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      setError("Something went wrong, try again");
      setLoading(null);
    }
  };

  if (status === "unauthenticated") {
    router.replace("/auth/sign-in");
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-6 py-16">
        <div className="rise max-w-xl">
          <h1 className="font-serif text-[44px] leading-[1.05] tracking-[-0.02em] text-ink">Choose a plan</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-2">
            Unlock the long-form topics and higher daily limits. Renews monthly, cancel any time.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {PLANS.map((plan, i) => {
            const featured = plan.id === "cracker";
            return (
              <section
                key={plan.id}
                className={cn(
                  "rise flex flex-col rounded-2xl border bg-raised p-8",
                  featured ? "border-ink/40 shadow-float" : "border-line shadow-card"
                )}
                style={{ ["--rise-delay" as string]: `${80 + i * 60}ms` }}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-serif text-[26px] text-ink">{plan.name}</h2>
                  {plan.badge ? <span className="text-[13px] text-ink-3">{plan.badge}</span> : null}
                </div>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="relative font-mono text-[40px] leading-none text-ink tnum">
                    ₹{plan.price}
                    {featured ? (
                      <PenMark kind="underline" className="absolute -bottom-2 left-0 h-2.5 w-full" delay={500} />
                    ) : null}
                  </span>
                  <span className="text-[14px] text-ink-3">a month</span>
                </div>
                <p className="mt-3 font-mono text-[12px] text-ink-3 tnum">
                  <span className="line-through">₹{plan.original}</span>{" "}
                  · saves ₹{plan.original - plan.price} a month
                </p>

                <ul className="mt-8 flex-1 divide-y divide-line border-y border-line">
                  {plan.features.map(({ label, detail }) => (
                    <li key={label} className="grid grid-cols-[16px_1fr] gap-3 py-3">
                      <Check size={16} strokeWidth={1.5} className="mt-0.5 text-ink-3" />
                      <div>
                        <p className="text-[14px] text-ink">{label}</p>
                        <p className="mt-0.5 font-mono text-[12px] text-ink-3">{detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <Button
                  className="mt-8 w-full"
                  size="lg"
                  variant={featured ? "default" : "secondary"}
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={loading !== null || status === "loading"}
                >
                  {loading === plan.id ? "Opening payment…" : `Subscribe to ${plan.name}`}
                </Button>
              </section>
            );
          })}
        </div>

        {error ? <p className="mt-6 text-center text-sm text-bad">{error}</p> : null}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[13px] text-ink-3">
          <span>Payments are handled by Razorpay</span>
          <Link href="/dashboard" className="transition-colors hover:text-ink">
            Back to dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
