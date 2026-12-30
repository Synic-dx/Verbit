import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { PenMark } from "@/components/pen-mark";
import { QuestionSheet } from "@/components/landing/question-sheet";
import { TOPICS } from "@/lib/topics";

const NOTES = [
  {
    title: "A new question every click",
    body: "Each question is written on demand and grounded in retrieved PYQs, so the sentence structures, option styles and difficulty mirror the real paper.",
  },
  {
    title: "Scored topic by topic",
    body: "VerScore runs from 0 to 100 for each topic and maps to a percentile. Every answer moves it, weighted by difficulty and time taken.",
  },
  {
    title: "Corrected by your reports",
    body: "Report a flawed question and a second model reviews it. Valid reports remove the question and teach the generator to avoid the mistake.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />

      <main className="flex-1">
        <section className="mx-auto grid min-h-[calc(100svh-64px)] max-w-[1240px] items-center gap-12 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-16">
          <div className="rise max-w-xl">
            <p className="font-mono text-[12px] text-ink-3">For IPMAT and CAT aspirants</p>
            <h1 className="mt-4 font-serif text-[36px] font-normal leading-[1.06] tracking-[-0.02em] text-ink sm:text-[60px] sm:leading-[1.04]">
              Fresh verbal questions,{" "}
              <span className="relative inline-block whitespace-nowrap">
                pitched at your level
                <PenMark
                  kind="underline"
                  className="absolute -bottom-2 left-0 h-3 w-full"
                  delay={500}
                  duration={700}
                />
              </span>
            </h1>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-ink-2">
              Verbit writes a new question each time you click, modelled on 274 official IPMAT
              Indore PYQs. It keeps a separate VerScore for each of eight topics and adjusts the
              difficulty after every answer.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/auth/sign-in">Practise for free</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link href="/about">
                  How VerScore works
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
              </Button>
            </div>
            <p className="mt-8 text-[13px] text-ink-3">
              PYQs from seven years of IPMAT Indore, courtesy of{" "}
              <a
                href="https://www.afterboards.in/past-year-questions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink"
              >
                AfterBoards
              </a>
            </p>
          </div>

          <div className="rise lg:pl-4" style={{ ["--rise-delay" as string]: "120ms" }}>
            <QuestionSheet />
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-[1240px] px-6 py-16">
            <div className="grid gap-10 md:grid-cols-3 md:gap-12">
              {NOTES.map((n, i) => (
                <div key={n.title} className="grid grid-cols-[auto_1fr] gap-x-4">
                  <span className="pt-[3px] font-mono text-[12px] text-ink-3 tnum">0{i + 1}</span>
                  <div>
                    <h2 className="font-serif text-[22px] leading-snug text-ink">{n.title}</h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-6 py-12 md:flex-row md:items-baseline md:gap-12">
            <h2 className="shrink-0 text-[13px] text-ink-3">Eight topics, scored separately</h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 font-serif text-[19px] text-ink">
              {TOPICS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-6 py-5 font-mono text-[11px] text-ink-3">
          <span>© 2026 Shinjan Garain</span>
          <span className="flex gap-4">
            <Link href="/about" className="hover:text-ink">About</Link>
            <a href="https://github.com/Synic-dx" target="_blank" rel="noopener noreferrer" className="hover:text-ink">
              GitHub
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
