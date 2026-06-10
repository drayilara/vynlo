"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";

const PERSONAS = [
  {
    id: "ecomm",
    label: "Ecom brands",
    pain: "$150 a video. Two weeks of waiting. And it still fatigues in days.",
    solution: "Vynlo: five fresh angles before lunch, for about a dollar each.",
    cta: "Start free",
  },
  {
    id: "sellers",
    label: "TikTok sellers",
    pain: "The algorithm wants three posts a day. A creator on retainer gives you three a week.",
    solution: "Vynlo: native-feeling videos every day — no camera, no crew, no retainer.",
    cta: "Start free",
  },
  {
    id: "affiliates",
    label: "TikTok affiliates",
    pain: "You are the creator. Your GMV stops growing the day you run out of hours to film.",
    solution: "Vynlo multiplies you — unlimited products, zero filming.",
    cta: "Start free",
  },
  {
    id: "agencies",
    label: "Agencies",
    pain: "Your margin lives in the gap between what you charge and what it costs to produce.",
    solution: "Vynlo widens that gap — more creative output, same team size, no compromise on quality.",
    cta: "Start free",
  },
];

// Personas kept in data but not shown as tabs yet
const HIDDEN_IDS = ["agencies"];

type LedgerRow = { old: string; vynlo: string };

const LEDGERS: Record<string, { rows: LedgerRow[]; verdict: string }> = {
  ecomm: {
    rows: [
      { old: "1 creator brief", vynlo: "5 videos" },
      { old: "2 weeks of waiting", vynlo: "before lunch" },
      { old: "$750 + free samples", vynlo: "~$5" },
      { old: "fatigues anyway", vynlo: "next 5 queued" },
    ],
    verdict: "Same week. Different math.",
  },
  sellers: {
    rows: [
      { old: "1 creator on retainer", vynlo: "no retainer" },
      { old: "3 videos a week", vynlo: "3 videos a day" },
      { old: "$2,000+ a month", vynlo: "from $45 a month" },
      { old: "you wait", vynlo: "you post" },
    ],
    verdict: "The algorithm rewards volume.",
  },
  affiliates: {
    rows: [
      { old: "you film everything", vynlo: "you ship everything" },
      { old: "1 product per shoot", vynlo: "every product" },
      { old: "hours per video", vynlo: "minutes per video" },
      { old: "your hours = your ceiling", vynlo: "no ceiling" },
    ],
    verdict: "Multiply yourself.",
  },
  agencies: {
    rows: [
      { old: "more clients, more freelancers", vynlo: "more clients, same team" },
      { old: "production eats margin", vynlo: "margin widens" },
      { old: "$150 per deliverable", vynlo: "~$1 per video" },
      { old: "quality or volume", vynlo: "both" },
    ],
    verdict: "Margin is the product.",
  },
};

function LedgerVisual({ rows, verdict }: { rows: LedgerRow[]; verdict: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduceMotion = useReducedMotion();

  return (
    <div ref={ref} className="h-full flex items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-[460px] bg-[var(--surface-low)] border border-[var(--border-default)] rounded-2xl overflow-hidden">
        {/* Column headers */}
        <div className="grid grid-cols-2">
          <div className="px-5 py-4 border-b border-r border-[var(--border-default)]">
            <span className="font-body text-[12px] font-bold tracking-[0.1em] uppercase text-[var(--muted)]">
              The old way
            </span>
          </div>
          <div className="px-5 py-4 border-b border-[var(--border-default)]">
            <span className="font-body text-[12px] font-bold tracking-[0.1em] uppercase text-[var(--accent)]">
              Vynlo
            </span>
          </div>
        </div>

        {/* Rows */}
        {rows.map((row, i) => (
          <motion.div
            key={`${row.old}-${i}`}
            className="grid grid-cols-2 border-b border-dashed border-[var(--border)]"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
            animate={
              inView
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: reduceMotion ? 0 : 8 }
            }
            transition={
              inView
                ? { duration: 0.35, delay: 0.1 + i * 0.08, ease: "easeOut" }
                : { duration: 0.2, ease: "easeIn" }
            }
          >
            <div className="px-5 py-3.5 border-r border-dashed border-[var(--border)] font-body text-sm text-[var(--muted-2)] leading-snug">
              {row.old}
            </div>
            <div className="px-5 py-3.5 font-body text-sm font-semibold text-[var(--fg)] leading-snug">
              {row.vynlo}
            </div>
          </motion.div>
        ))}

        {/* Verdict */}
        <motion.div
          className="px-5 py-4 text-center"
          style={{ background: "rgba(0,255,106,0.07)" }}
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : { opacity: 0 }}
          transition={
            inView
              ? { duration: 0.4, delay: 0.1 + rows.length * 0.08 + 0.1 }
              : { duration: 0.2 }
          }
        >
          <span className="font-display font-bold text-[15px] tracking-[-0.01em] text-[var(--accent)]">
            {verdict}
          </span>
        </motion.div>
      </div>
    </div>
  );
}

export default function WhoItsForSection() {
  const [active, setActive] = useState("ecomm");
  const persona = PERSONAS.find((p) => p.id === active)!;
  const ledger = LEDGERS[active];

  return (
    <section id="who-its-for" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-14 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">Who it&apos;s for</span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          Do the math on your creative.
        </h2>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-full px-5 py-3">
            <img src="/meta.svg" alt="" className="h-5 md:h-6 w-auto brightness-0 invert" />
            <span className="font-display font-bold text-[var(--fg)] text-base md:text-lg leading-none">Meta</span>
          </span>
          <span className="inline-flex items-center gap-2 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-full px-5 py-3">
            <img src="/tiktok-shop.svg" alt="" className="h-5 md:h-6 w-auto brightness-0 invert" />
            <span className="font-display font-bold text-[var(--fg)] text-base md:text-lg leading-none">TikTok Shop</span>
          </span>
        </div>

        {/* Persona tabs */}
        <div role="tablist" className="mt-9 inline-flex flex-wrap justify-center gap-1.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-full p-1.5">
          {PERSONAS.filter((p) => !HIDDEN_IDS.includes(p.id)).map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={p.id === active}
              onClick={() => setActive(p.id)}
              className="border-none rounded-full px-5 py-2.5 font-body text-sm cursor-pointer"
              style={{
                background: p.id === active ? "var(--surface-highest)" : "transparent",
                color: p.id === active ? "var(--fg)" : "var(--fg-variant)",
                fontWeight: p.id === active ? 600 : 500,
                transition: "background var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Persona block */}
      <div className="lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14">
        <div className="lp-persona-card bg-[var(--surface)] border border-[var(--border-default)] rounded-[28px] p-2 grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-2 min-h-[480px]">
          {/* Copy */}
          <div className="lp-persona-copy px-6 py-8 md:px-[44px] md:pt-[44px] md:pb-[36px] flex flex-col gap-7">
            <p className="lp-persona-pain m-0 font-display italic font-medium text-[22px] md:text-[28px] leading-[1.35] tracking-[-0.02em] text-[var(--muted-4)]">
              {persona.pain}
            </p>
            <p className="lp-persona-solution m-0 font-display font-bold text-[26px] md:text-[32px] leading-[1.2] tracking-[-0.025em] text-[var(--fg)]">
              {persona.solution}
            </p>
            <div className="mt-auto flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-[22px] py-3.5 rounded-xl font-body text-sm font-bold no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
              >
                {persona.cta}
                <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
              </Link>
            </div>
          </div>
          {/* Visual */}
          <div className="lp-persona-visual relative rounded-[22px] bg-[var(--bg)] border border-[var(--border)] overflow-hidden min-h-[460px]">
            <LedgerVisual key={active} rows={ledger.rows} verdict={ledger.verdict} />
          </div>
        </div>
      </div>
    </section>
  );
}
