"use client";

import { memo, useState } from "react";

import { FAQ_ITEMS } from "@/lib/billing/faq";

const FaqItem = memo(function FaqItem({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-[var(--border)]">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="w-full bg-transparent border-none px-1 py-[26px] flex items-start justify-between gap-6 cursor-pointer text-left text-[var(--fg)]"
      >
        <span className="lp-faq-q font-display font-bold text-[22px] tracking-[-0.02em] leading-[1.3] text-[var(--fg)] flex-1">
          {q}
        </span>
        <span
          className="flex-none w-9 h-9 rounded-full flex items-center justify-center"
          style={{
            border: "1px solid var(--border-default)",
            background: open ? "var(--accent)" : "var(--surface)",
            transform: open ? "rotate(45deg)" : "rotate(0deg)",
            transition: "background var(--dur-fast) var(--ease-out), transform var(--dur-base) var(--ease-out)",
          }}
        >
          <span
            className="material-symbols-outlined text-[18px] font-bold"
            style={{ color: open ? "var(--on-accent)" : "var(--fg)" }}
          >
            add
          </span>
        </span>
      </button>
      <div className={`faq-body ${open ? "open" : ""}`}>
        <div className="overflow-hidden">
          <p className="lp-faq-answer m-0 px-1 pr-[100px] pb-7 font-body text-base leading-[1.6] text-[var(--fg-variant)] max-w-[760px]">
            {a}
          </p>
        </div>
      </div>
    </div>
  );
});

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-cols-faq lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] gap-10 md:gap-16 items-start">
        {/* Left rail */}
        <div className="md:sticky md:top-20">
          <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">FAQ</span>
          <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[56px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
            Questions,<br />answered.
          </h2>
          <button
            onClick={() => window.$crisp?.push(['do', 'chat:open'])}
            className="mt-7 inline-flex items-center gap-2.5 px-3.5 py-2.5 border border-[var(--border-default)] rounded-full bg-[var(--surface)] font-body text-[13px] text-[var(--fg-variant)] cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--surface-high)] transition-all duration-150"
          >
            Something else?{" "}
            <span className="text-[var(--fg)] font-medium">Ask us.</span>
          </button>
        </div>

        {/* Right accordion */}
        <div className="border-t border-[var(--border)]">
          {FAQ_ITEMS.map((f, i) => (
            <FaqItem
              key={f.q}
              q={f.q}
              a={f.a}
              open={openIdx === i}
              onToggle={() => setOpenIdx(openIdx === i ? -1 : i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
