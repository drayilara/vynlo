"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import CountUp from "./CountUp";

const VARIANTS = [
  { thumb: "/actors/ivy.webp", title: "Hook · POV unboxing", actor: "Ivy", roas: "5.4×", ctr: "3.2%", status: "SCALE", tone: "win" as const },
  { thumb: "/actors/dayo.webp", title: "Hook · 30-day results", actor: "Dayo", roas: "4.1×", ctr: "2.7%", status: "SCALE", tone: "win" as const },
  { thumb: "/actors/nia.webp", title: "Hook · Comparison vs X", actor: "Nia", roas: "2.8×", ctr: "1.9%", status: "TEST", tone: "neutral" as const },
  { thumb: "/actors/marcus.webp", title: "Hook · Did I get scammed?", actor: "Marcus", roas: "0.6×", ctr: "0.7%", status: "KILL", tone: "down" as const },
];

const METRICS = [
  { label: "Blended ROAS", target: 4.2, decimals: 1, prefix: "", suffix: "×", delta: "+1.6×" },
  { label: "Hook-rate", target: 62, decimals: 0, prefix: "", suffix: "%", delta: "+18pp" },
  { label: "CPM", target: 8.4, decimals: 2, prefix: "$", suffix: "", delta: "−34%" },
];

const ROWS_AT = 1.3;          /* table cascade start */
const VERDICTS_AT = 2.4;      /* first verdict lands */
const VERDICT_GAP = 0.35;

function ObjectionDashboard({ on, rm }: { on: boolean; rm: boolean }) {
  const shown = rm || on;

  return (
    <motion.div
      className="lp-obj-dashboard bg-[var(--surface)] border border-[var(--border-default)] rounded-3xl p-6 flex flex-col gap-[18px] relative overflow-hidden shadow-[var(--shadow-2xl)]"
      initial={false}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={shown && !rm ? { duration: 0.6, ease: "easeOut" } : { duration: 0.25 }}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="font-body text-[11px] font-bold tracking-[0.1em] text-[var(--muted-4)] uppercase">Creative performance · 30d</div>
          <div className="font-display font-bold text-lg text-[var(--fg)] tracking-[-0.02em] mt-1">Glow Serum · Meta + TikTok</div>
        </div>
        <motion.div
          className="inline-flex items-center gap-1.5 px-2.5 py-[5px] bg-[rgba(0,255,106,0.1)] border border-[rgba(0,255,106,0.22)] rounded-full font-body text-[10px] font-bold tracking-[0.06em] text-[var(--accent)]"
          initial={false}
          animate={shown ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
          transition={shown && !rm ? { type: "spring", stiffness: 300, damping: 18, delay: 0.3 } : { duration: 0.2 }}
        >
          <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" style={{ animation: rm ? undefined : "vynlo-pulse 1.4s step-end infinite" }} />
          LIVE
        </motion.div>
      </div>

      {/* Metrics — count up on entry */}
      <div className="grid grid-cols-3 gap-2.5">
        {METRICS.map((m, i) => (
          <motion.div
            key={m.label}
            className="p-3 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl"
            initial={false}
            animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={shown && !rm ? { duration: 0.4, delay: 0.4 + i * 0.12, ease: "easeOut" } : { duration: 0.2 }}
          >
            <div className="font-body text-[10px] text-[var(--muted)] tracking-[0.08em] uppercase">{m.label}</div>
            <div className="flex items-baseline gap-1.5 mt-1.5">
              <span className="font-display font-bold text-[22px] tracking-[-0.02em] text-[var(--fg)]">
                {rm ? (
                  <span>{m.prefix}{m.target.toFixed(m.decimals)}{m.suffix}</span>
                ) : (
                  <CountUp target={m.target} decimals={m.decimals} prefix={m.prefix} suffix={m.suffix} active={on} delay={0.4 + i * 0.12} />
                )}
              </span>
              <motion.span
                className="font-body text-[11px] font-bold text-[var(--accent)]"
                initial={false}
                animate={shown ? { opacity: 1 } : { opacity: 0 }}
                transition={shown && !rm ? { duration: 0.3, delay: 1.6 + i * 0.1 } : { duration: 0.2 }}
              >
                {m.delta}
              </motion.span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Variants table — rows cascade, verdicts land in sequence */}
      <div className="bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[14px] p-1.5">
        <div className="grid gap-2 px-3 py-2 font-body text-[10px] font-bold tracking-[0.08em] uppercase text-[var(--muted)] border-b border-[var(--border-default)]" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 60px 80px" }}>
          <span>Variant</span>
          <span className="text-right">ROAS</span>
          <span className="text-right">CTR</span>
          <span className="text-right">Status</span>
        </div>
        {VARIANTS.map((v, i) => {
          const sColor = v.tone === "win" ? "var(--accent)" : v.tone === "down" ? "#FF6B6B" : "var(--fg-variant)";
          const sBg = v.tone === "win" ? "rgba(0,255,106,0.1)" : v.tone === "down" ? "rgba(255,68,68,0.08)" : "var(--surface-high)";
          const sBorder = v.tone === "win" ? "rgba(0,255,106,0.2)" : v.tone === "down" ? "rgba(255,68,68,0.18)" : "var(--border-default)";
          const verdictDelay = VERDICTS_AT + i * VERDICT_GAP;
          const isKill = v.tone === "down";

          return (
            <motion.div
              key={v.title}
              className="grid gap-2 px-3 py-2.5 items-center"
              style={{ gridTemplateColumns: "minmax(0,1fr) 60px 60px 80px", borderBottom: i === VARIANTS.length - 1 ? "none" : "1px solid var(--border)" }}
              initial={false}
              animate={shown ? { opacity: 1, x: 0 } : { opacity: 0, x: 14 }}
              transition={shown && !rm ? { duration: 0.35, delay: ROWS_AT + i * 0.15, ease: "easeOut" } : { duration: 0.2 }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <motion.div
                  className="w-9 h-9 rounded-[6px] overflow-hidden flex-none"
                  initial={false}
                  animate={
                    isKill && shown
                      ? { filter: "saturate(0.4) brightness(0.6)" }
                      : { filter: "saturate(1) brightness(1)" }
                  }
                  transition={shown && !rm ? { duration: 0.4, delay: verdictDelay } : { duration: 0.2 }}
                >
                  <img src={v.thumb} alt="" className="w-full h-full object-cover" />
                </motion.div>
                <div className="min-w-0">
                  <div className="relative inline-block max-w-full">
                    <motion.div
                      className="font-body text-xs font-semibold truncate"
                      initial={false}
                      animate={isKill && shown ? { color: "var(--muted)" } : { color: "var(--fg)" }}
                      transition={shown && !rm ? { duration: 0.35, delay: verdictDelay } : { duration: 0.2 }}
                    >
                      {v.title}
                    </motion.div>
                    {isKill && (
                      <motion.div
                        className="absolute left-0 right-0 top-1/2 h-px bg-[var(--muted)] origin-left pointer-events-none"
                        initial={false}
                        animate={shown ? { scaleX: 1 } : { scaleX: 0 }}
                        transition={shown && !rm ? { duration: 0.35, delay: verdictDelay + 0.15, ease: "easeOut" } : { duration: 0.2 }}
                      />
                    )}
                  </div>
                  <div className="font-body text-[10px] text-[var(--muted)]">Actor · {v.actor}</div>
                </div>
              </div>
              <div className="font-display font-bold text-[13px] text-right tracking-[-0.01em]" style={{ color: isKill ? "var(--muted)" : "var(--fg)" }}>{v.roas}</div>
              <div className="font-body text-xs text-right" style={{ color: isKill ? "var(--muted)" : "var(--fg-variant)" }}>{v.ctr}</div>
              <div className="text-right">
                <motion.span
                  className="inline-block px-2 py-[3px] rounded-full font-body text-[9px] font-bold tracking-[0.08em]"
                  style={{ color: sColor, background: sBg, border: `1px solid ${sBorder}` }}
                  initial={false}
                  animate={
                    shown
                      ? { opacity: 1, scale: 1, rotate: 0 }
                      : isKill
                        ? { opacity: 0, scale: 1.6, rotate: -8 }
                        : { opacity: 0, scale: v.tone === "win" ? 1.3 : 1 }
                  }
                  transition={
                    shown && !rm
                      ? { type: "spring", stiffness: 320, damping: 16, delay: verdictDelay }
                      : { duration: 0.2 }
                  }
                >
                  {v.status}
                </motion.span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

export default function ObjectionsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const rm = !!reduceMotion;
  const shown = rm || inView;

  return (
    <section className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] text-[var(--fg)]">
          Yeah, we know what you&apos;re thinking.
        </h2>
      </div>
      <div ref={ref} className="lp-obj lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-8 md:gap-14 items-center">
        {/* Text column */}
        <div className="lp-obj-text flex flex-col gap-7">
          <motion.div
            className="flex flex-col gap-1"
            initial={false}
            animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={shown && !rm ? { duration: 0.5, ease: "easeOut" } : { duration: 0.25 }}
          >
            <span className="lp-obj-glyph font-display font-bold text-[120px] leading-[0.7] text-[var(--surface-high)] select-none block" aria-hidden="true">&ldquo;</span>
            <p className="lp-obj-quote m-0 font-display italic font-medium text-[24px] md:text-[30px] leading-[1.3] tracking-[-0.02em] text-[var(--muted-4)]">
              Will it actually convert? Or just look fake?
            </p>
          </motion.div>
          <div className="flex items-center gap-3 font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">
            <motion.span
              className="inline-block w-8 h-px bg-[var(--accent)] origin-left"
              initial={false}
              animate={shown ? { scaleX: 1 } : { scaleX: 0 }}
              transition={shown && !rm ? { duration: 0.4, delay: 0.25, ease: "easeOut" } : { duration: 0.2 }}
            />
            <motion.span
              initial={false}
              animate={shown ? { opacity: 1 } : { opacity: 0 }}
              transition={shown && !rm ? { duration: 0.35, delay: 0.35 } : { duration: 0.2 }}
            >
              Our answer
            </motion.span>
          </div>
          <motion.h3
            className="lp-h3 m-0 font-display font-bold text-[36px] md:text-[48px] leading-[1.05] tracking-[-0.03em] text-[var(--fg)]"
            initial={false}
            animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={shown && !rm ? { duration: 0.5, delay: 0.4, ease: "easeOut" } : { duration: 0.25 }}
          >
            Built to convert,<br />not just engage.
          </motion.h3>
          <motion.p
            className="m-0 font-body text-[17px] leading-[1.6] text-[var(--fg-variant)] max-w-[520px]"
            initial={false}
            animate={shown ? { opacity: 1 } : { opacity: 0 }}
            transition={shown && !rm ? { duration: 0.5, delay: 0.55 } : { duration: 0.25 }}
          >
            Every actor, format, and script is tuned for feed behaviour. Test fast. Kill the losers. Scale the winners.
          </motion.p>
        </div>
        {/* Visual column */}
        <ObjectionDashboard on={inView} rm={rm} />
      </div>
    </section>
  );
}
