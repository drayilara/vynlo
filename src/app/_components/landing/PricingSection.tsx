"use client";

import { useState } from "react";
import Link from "next/link";
import FreeTrialPill from "./FreeTrialPill";

// Anchored high → low: the biggest price reads first
const PLANS = [
  { id: "scale", name: "Scale", monthly: 299, yearly: 2870, yearlySave: 718, bestFor: "Brands running multiple products or markets", featured: false },
  { id: "growth", name: "Growth", monthly: 100, yearly: 960, yearlySave: 240, bestFor: "Brands scaling their creative output", featured: true },
  { id: "starter", name: "Starter", monthly: 45, yearly: 432, yearlySave: 108, bestFor: "Brands getting their first ads out", featured: false },
];

function PlanCard({ name, monthly, yearly, yearlySave, bestFor, featured, billing }: typeof PLANS[0] & { billing: string }) {
  const isYearly = billing === "yearly";
  const price = isYearly ? yearly : monthly;
  const priceLabel = isYearly ? "/ year" : "/ month";

  return (
    <div
      className="lp-plan-card relative rounded-3xl flex flex-col gap-7 min-h-[380px]"
      style={{
        padding: "36px 32px 28px",
        background: featured ? "var(--surface-low)" : "var(--surface)",
        border: featured ? "1px solid rgba(0,255,106,0.35)" : "1px solid var(--border-default)",
        boxShadow: featured ? "var(--glow-green-sm)" : "none",
      }}
    >
      {featured && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-[5px] bg-[var(--accent)] text-[var(--on-accent)] font-body text-[10px] font-bold tracking-[0.12em] uppercase rounded-full whitespace-nowrap">
          Most popular
        </div>
      )}
      <div>
        <div className="font-body text-[11px] font-bold tracking-[0.14em] text-[var(--muted-4)] uppercase">{name}</div>
        <div className="mt-3.5 font-body text-xs text-[var(--muted)]">Best for</div>
        <div className="mt-1 font-body font-medium text-[14px] tracking-[-0.01em] text-[var(--muted)] leading-[1.35]">{bestFor}</div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline gap-1.5">
          <span className="lp-plan-price font-display font-bold text-[64px] tracking-[-0.04em] text-[var(--fg)] leading-none">
            ${price.toLocaleString()}
          </span>
          <span className="font-body text-sm text-[var(--muted)]">{priceLabel}</span>
        </div>
        {isYearly && (
          <div className="font-body text-xs text-[var(--accent)] font-semibold">Save ${yearlySave}/yr</div>
        )}
      </div>
      <div className="mt-auto">
        {featured ? (
          <Link
            href="/signup"
            className="group w-full bg-[var(--accent)] text-[var(--on-accent)] border-none px-[18px] py-3.5 rounded-xl font-body text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-[var(--glow-cta)] no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Start free
            <span className="material-symbols-outlined text-[16px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
          </Link>
        ) : (
          <Link
            href="/signup"
            className="w-full bg-[var(--surface-highest)] text-[var(--fg)] border border-[var(--border-strong)] px-[18px] py-3.5 rounded-xl font-body text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Start free
          </Link>
        )}
        <div className="mt-2.5 text-center font-body text-xs text-[var(--muted)]">No credit card required</div>
      </div>
    </div>
  );
}

export default function PricingSection() {
  const [billing, setBilling] = useState("yearly");

  return (
    <section id="pricing" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-6 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">Pricing</span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          Pick the plan that fits your output.
        </h2>
        <div className="mt-7">
          <FreeTrialPill />
        </div>
      </div>

      {/* Billing toggle */}
      <div className="flex justify-center my-7 mb-12">
        <div className="inline-flex bg-[var(--surface)] border border-[var(--border-default)] rounded-full p-1 gap-0.5 relative">
          {[
            { id: "monthly", label: "Monthly" },
            { id: "yearly", label: "Yearly" },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setBilling(opt.id)}
              className="border-none rounded-full px-[22px] py-2.5 font-body text-sm cursor-pointer inline-flex items-center gap-2"
              style={{
                background: billing === opt.id ? "var(--surface-highest)" : "transparent",
                color: billing === opt.id ? "var(--fg)" : "var(--fg-variant)",
                fontWeight: billing === opt.id ? 600 : 500,
                transition: "background var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out)",
              }}
            >
              {opt.label}
              {opt.id === "yearly" && (
                <span className="font-body text-[10px] font-bold tracking-[0.08em] text-[var(--accent)] bg-[rgba(0,255,106,0.12)] border border-[rgba(0,255,106,0.22)] px-1.5 py-0.5 rounded-full">
                  SAVE 20%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      <div className="lp-cols-3 lp-section-pad max-w-[1180px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-3 gap-[22px]">
        {PLANS.map((p) => (
          <PlanCard key={p.id} {...p} billing={billing} />
        ))}
      </div>

      {/* See full pricing */}
      <div className="mt-9 flex justify-center">
        <a
          href="/plans"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-[18px] py-3 rounded-full border border-[var(--border-default)] bg-[var(--surface)] font-body text-sm font-semibold text-[var(--fg)] no-underline"
        >
          See full plan comparison
          <span className="material-symbols-outlined text-[16px] text-[var(--fg-variant)]">arrow_outward</span>
        </a>
      </div>
    </section>
  );
}
