import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AppHeader } from "@/components/app-header";
import { PenMark } from "@/components/pen-mark";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How Verbit works: VerScore, adaptive difficulty and RAG | Verbit",
  description:
    "How Verbit writes IPMAT and CAT verbal questions: the RAG pipeline on 274 official PYQs, the VerScore scale, Elo-style adaptive difficulty and calibration.",
};

const SECTIONS = [
  { id: "free", label: "Why it is free" },
  { id: "limits", label: "Daily limits" },
  { id: "news", label: "Current affairs" },
  { id: "errors", label: "There will be errors" },
  { id: "verscore", label: "How VerScore works" },
  { id: "elo", label: "Adaptive difficulty" },
  { id: "calibration", label: "Calibration" },
  { id: "irt", label: "Question difficulty" },
  { id: "rag", label: "RAG pipeline" },
  { id: "dedupe", label: "Deduplication" },
  { id: "topics", label: "Topic coverage" },
  { id: "stack", label: "Tech stack" },
];

export default async function AboutPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.isAdmin === true;
  const dailyLimit = 5; // Pro tier limit; free users get 1/day, Cracker gets 8/day

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader isAdmin={isAdmin} />
      <div className="mx-auto w-full max-w-[1240px] flex-1 px-6 pb-20 pt-12">
        <div className="grid gap-12 lg:grid-cols-[200px_minmax(0,680px)] lg:gap-20">
        <aside className="hidden lg:block">
          <nav className="sticky top-8 space-y-1 text-[13px]" aria-label="On this page">
            <p className="mb-3 text-ink-3">On this page</p>
            {SECTIONS.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`} className="block py-1 text-ink-2 transition-colors hover:text-ink">
                {sec.label}
              </a>
            ))}
          </nav>
        </aside>
        <article className="rise space-y-12 font-serif text-[18px] leading-[1.7] text-ink-2 [&_strong]:font-medium [&_strong]:text-ink [&_b]:font-medium [&_em]:not-italic [&_em]:text-ink">
          <header>
            <p className="font-mono text-[12px] text-ink-3">About</p>
            <h1 className="mt-3 font-serif text-[52px] leading-[1.02] tracking-[-0.02em] text-ink">
              Why I built{" "}
              <span className="relative inline-block">
                Verbit
                <PenMark kind="underline" className="absolute -bottom-2 left-0 h-3 w-full" delay={400} />
              </span>
            </h1>
          </header>

          <p className="border-l-2 border-pen pl-5 font-sans text-[15px] leading-relaxed text-ink">
            The RAG pipeline draws on <span className="font-mono tnum">274</span> official IPMAT Indore VA PYQs,
            provided free by{" "}
            <a href="https://www.afterboards.in/past-year-questions" target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              AfterBoards
            </a>
            .
          </p>

          <section className="space-y-4">
            <p>
              Hi, I&apos;m Shinjan — 1st Year IPM student at IIM Indore.
              I&apos;ve always guided aspirants to use carefully curated prompts to
              leverage the full power of LLMs for verbal ability practice — and it
              genuinely works well. But the process is inefficient: crafting the right
              prompt every time, copy-pasting outputs, manually tracking what
              you&apos;ve already done. A lot of time gets wasted on logistics instead
              of actual practice. So I decided to automate the entire workflow into
              a single platform — one that generates{" "}
              <strong>unlimited</strong> fresh questions,{" "}
              <strong>adapts</strong> to your skill level{" "}
              <strong>in real time</strong>, and costs you{" "}
              <strong>absolutely nothing</strong>. That&apos;s Verbit.
            </p>
          </section>

          <section id="free" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Why It&apos;s Free (and will stay free)</h2>
            <p>
              This platform is 100% automated — every question, every evaluation,
              every difficulty adjustment is done by AI. There is no human curation,
              no editorial board, no team of content writers. Because of that, I
              don&apos;t want personal accountability for the quality of every single
              output. That&apos;s why it&apos;s free. I am not going to be another one of those
              {" "}&ldquo;cracked IPMAT, now let me monetize my rank&rdquo; type mentors.
              I have no interest in building a coaching brand off this.
            </p>
            <p>
              The AI credits (OpenAI API calls) that power every question generation
              and evaluation are paid out of my own pocket, and I&apos;m fine bearing
              that cost for as long as I can. My goal is to keep Verbit free and donation-based for everyone, so every rupee collected will go directly toward purchasing more API credits to keep the platform running. No profit, no middlemen.
              If donation raising ever fails, I may introduce a subscription, but even then, I will never charge above the actual API costs. That would make Verbit the most affordable self-learning tool in the market—no markup, no hidden fees, just transparent pricing.
            </p>
          </section>

          <section id="limits" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Daily Limits on RC &amp; Conversation Sets</h2>
            <p>
              Reading Comprehension and Conversation Sets are the most token-heavy
              features on the platform — each set involves generating a full passage
              plus 6 questions with explanations. To keep costs sustainable, each
              user is limited to <strong>{dailyLimit} sets per day</strong> for each of these
              two topics. The limit resets at 12:00 AM IST.
            </p>
            <p>
              Honestly, {dailyLimit} sets a day is a lot more than most people will bother doing
              in a single sitting. If you&apos;re consistently hitting the cap, you&apos;re
              already putting in serious work.
            </p>
          </section>

          <section id="news" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Current Affairs & News Relevance</h2>
            <p>
              <strong>Reading Comprehension</strong> and <strong>Conversation Sets</strong> on Verbit are powered by a live news pipeline: every time you generate a set, the system fetches trending headlines from major global and Indian news sources using the NewsAPI. These headlines are woven into the prompts, so the passages and dialogues you see are often inspired by real, current events, viral topics, and issues that matter right now.
            </p>
            <p>
              This means your RCs and Convo Sets are not just exam-relevant—they're also great for building perspectives on contemporary issues, which is invaluable for extempore rounds, group discussions, and interviews. Practicing with these up-to-date, context-rich passages helps you develop the awareness and articulation needed to tackle open-ended questions and real-world scenarios in any selection process.
            </p>
          </section>

          <section id="errors" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">There Will Be Errors</h2>
            <p>
              Let me be upfront: there <em>will</em> be mistakes. AI-generated questions
              are not perfect. You&apos;ll encounter questions with ambiguous options,
              debatable answers, or occasional factual slips. That&apos;s the nature of
              a fully automated system. But I&apos;ve built a whole ML pipeline to deal with it.
            </p>
            <p>
              When you hit the <strong>&ldquo;Report bad question&rdquo;</strong> button and
              describe what&apos;s wrong, the system doesn&apos;t just blindly remove the
              question. It sends your report and the full question to another AI evaluator
              that independently assesses whether the question is actually flawed. If
              your report is valid — say the correct answer is wrong, there are
              multiple correct options, or the passage contradicts the question — the
              question gets flagged and permanently removed from the database. The
              AI&apos;s analysis of <em>what went wrong</em> then gets stored as an
              instruction for subsequent question generation, so the same type of
              mistake is less likely to happen again. If the AI determines the
              question is actually fine and your report isn&apos;t valid, the question is
              retained. It&apos;s a self-correcting feedback loop.
            </p>
          </section>

          <section id="verscore" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">How VerScore Works</h2>
            <p>
              Your VerScore is a per-topic adaptive rating on a 0–100 scale. Under
              the hood, it&apos;s mapped to a <strong>percentile</strong> using a new anchor-based scale:
            </p>
            <div className="rounded-xl bg-sunken px-5 py-4 font-mono text-[13px] leading-relaxed text-ink tnum">
              <p>VerScore → Percentile anchors:</p>
              <ul>
                <li>0 → 50th percentile</li>
                <li>50 → 90th percentile</li>
                <li>65 → 95th percentile</li>
                <li>75 → 98th percentile</li>
                <li>85 → 99th percentile</li>
                <li>95 → 99.8th percentile</li>
                <li>100 → 100th percentile</li>
              </ul>
              <p>Mapping is piecewise linear between anchors.</p>
            </div>
            <p>
              A VerScore of 0 maps to the 50th percentile (average), 50 to the 90th, 65 to the 95th, 75 to the 98th, 85 to the 99th, 95 to the 99.8th, and 100 to the 100th percentile. This new mapping more closely matches real exam percentiles and makes progress at the top end much harder.
            </p>
          </section>

          <section id="elo" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Adaptive Difficulty (Elo-inspired)</h2>
            <p>
              After every question, your VerScore is updated using an Elo-like
              system. Your current score and the question&apos;s difficulty are both
              converted to percentiles, and an <strong>expected probability of
              success</strong> is computed:
            </p>
            <div className="rounded-xl bg-sunken px-5 py-4 font-mono text-[13px] leading-relaxed text-ink tnum">
              <p>E = 1 / (1 + 10^((Q_percentile − U_percentile) / 10))</p>
            </div>
            <p>
              The delta is then K × gapScale × (actual − expected), where K = 4.5,
              and gapScale amplifies updates when the gap between your level and the
              question&apos;s level is large. A <strong>speed factor</strong> (ratio of
              ideal time to your actual time, clamped between 0.6 and 1.4) further
              adjusts the update — solving faster than expected boosts you more,
              solving slower dampens the gain.
            </p>
          </section>

          <section id="calibration" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Calibration Phase</h2>
            <p>
              When you first start a topic, Verbit doesn&apos;t know your level. Instead
              of starting you at zero and making you grind through easy questions,
              it runs a <strong>calibration phase</strong> — a fixed sequence of
              questions at predetermined difficulty levels spanning the full range.
            </p>
            <p>
              For most topics, that&apos;s 10 questions at difficulties [10, 20, 30, …, 100].
              For RC and Conversation Sets, it&apos;s 3 sets at [30, 60, 90] (because
              each set is itself 4–5 questions, so you&apos;re still answering 12–15
              questions total).
            </p>
            <p>
              Your initial VerScore is computed using a blend of <strong>difficulty-weighted
              accuracy (60%)</strong> and <strong>raw accuracy (40%)</strong>, with speed
              adjustments applied. Getting hard questions right yields a higher initial
              score than getting only easy ones right.
            </p>
          </section>

          <section id="irt" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Dynamic Question Difficulty (IRT-Bayesian)</h2>
            <p>
              Questions aren&apos;t static either. Every question in the database has its
              own difficulty rating that evolves over time based on how users perform
              on it. This uses an <strong>Item Response Theory (IRT)</strong>-inspired
              Bayesian update:
            </p>
            <div className="rounded-xl bg-sunken px-5 py-4 font-mono text-[13px] leading-relaxed text-ink tnum">
              <p>P(success) = 1 / (1 + exp(−(θ − b) / s))</p>
              <p className="mt-1">surprise = actual − P(success)</p>
              <p className="mt-1">new_difficulty = old − learningRate × surprise × speedFactor</p>
            </div>
            <p>
              Here θ is the solver&apos;s VerScore, b is the question&apos;s current difficulty,
              and s is a scale parameter. If strong users consistently get a question
              wrong, its difficulty drifts upward. If weak users consistently get it
              right, it drifts down. The learning rate decays with √(attemptCount),
              so well-tested questions stabilise over time.
            </p>
          </section>

          <section id="rag" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">RAG Pipeline (Retrieval-Augmented Generation)</h2>
            <p>
              Questions aren&apos;t generated from thin air. The 274 official IPMAT Indore Verbal Ability PYQs used to train Verbit&apos;s RAG model were sourced from AfterBoards, who generously provided them for this project. These PYQs are not distributed, but serve as reference for generating new, exam-style practice. I scanned and extracted these previous year question papers and stored them as reference documents in MongoDB. When generating a new question, the system retrieves relevant past questions as few-shot examples and feeds them to the LLM alongside detailed topic-specific prompts. This grounds the output in real exam patterns — the sentence structures, option styles, and difficulty curves all mirror actual IPMAT/CAT verbal sections.
            </p>
          </section>

          <section id="dedupe" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Deduplication</h2>
            <p>
              Nobody wants to see the same vocabulary word or idiom twice. The system
              tracks every word/idiom you&apos;ve already been tested on and actively
              avoids repeating them — both when sampling from the existing question
              pool and when generating new ones. For RC and Conversation Sets, it
              deduplicates at the <em>passage level</em>, tracking passage titles/themes
              to ensure you get diverse reading material instead of seeing the same
              domain repeated.
            </p>
          </section>

          <section id="topics" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Topic Coverage</h2>
            <p>
              Verbit covers 8 verbal aptitude topics modelled after the IPMAT and CAT
              exam patterns:
            </p>
            <ul className="space-y-1 font-sans text-[15px] text-ink-2 [&>li]:border-b [&>li]:border-line [&>li]:py-2">
              <li><strong>Reading Comprehension Sets</strong> — full passage + 4–5 MCQs</li>
              <li><strong>Conversation Sets</strong> — dialogue-based passage + questions</li>
              <li><strong>Parajumbles</strong> — rearrange jumbled sentences</li>
              <li><strong>Vocabulary Usage</strong> — contextual word usage</li>
              <li><strong>Paracompletions</strong> — complete a paragraph</li>
              <li><strong>Sentence Completions</strong> — fill-in-the-blank</li>
              <li><strong>Sentence Correction</strong> — identify and fix errors</li>
              <li><strong>Idioms &amp; Phrases</strong> — meaning and usage</li>
            </ul>
            <p>
              Each topic has its own detailed prompt engineered to match the exact
              format observed in real PYQ papers, with 20+ diverse domain examples to
              ensure variety.
            </p>
          </section>

          <section id="stack" className="scroll-mt-8 space-y-4">
            <h2 className="pt-2 font-serif text-[28px] leading-tight tracking-[-0.01em] text-ink">Tech Stack</h2>
            <ul className="space-y-1 font-sans text-[15px] text-ink-2 [&>li]:border-b [&>li]:border-line [&>li]:py-2">
              <li>Next.js (App Router, TypeScript)</li>
              <li>MongoDB Atlas</li>
              <li>OpenAI GPT-4o</li>
              <li>NextAuth (Google OAuth + credentials)</li>
              <li>Tailwind CSS</li>
              <li>Deployed on Vercel</li>
            </ul>
          </section>

          <section className="border-t border-line pt-8">
            <p className="font-sans text-[14px] text-ink-3">
              Built with a lot of caffeine and a little bit of spite for overpriced
              coaching. If you find a bug, hit the report button. If you like it,
              tell a friend.
            </p>
          </section>
        </article>
        </div>
      </div>
    </div>
  );
}
