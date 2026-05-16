"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import Link from "next/link";

const PERSONAS = [
  {
    id: "ecomm",
    label: "Ecomm brands",
    pain: "Your best ad stopped working on Friday. By Monday you need five new angles ready to test.",
    solution: "Vynlo gives you a creative pipeline that moves as fast as your ad account.",
    cta: "I run an ecomm brand",
  },
  {
    id: "sellers",
    label: "TikTok sellers",
    pain: "Content is your entire business. One great video sells out your inventory.",
    solution: "Vynlo lets you generate dozens of native-feeling videos without a camera, a crew, or a creator on retainer.",
    cta: "I sell on TikTok Shop",
  },
  {
    id: "affiliates",
    label: "TikTok affiliates",
    pain: "You can\u2019t send samples to creators because you are the creator. So you\u2019re filming everything yourself \u2014 and you\u2019re hitting a ceiling.",
    solution: "Vynlo lets you multiply yourself, unlimited products, and no camera required.",
    cta: "I\u2019m an affiliate",
  },
  {
    id: "agencies",
    label: "Agencies",
    pain: "Your margin lives in the gap between what you charge and what it costs to produce.",
    solution: "Vynlo widens that gap \u2014 more creative output, same team size, no compromise on quality.",
    cta: "I run an agency",
  },
];

/* ---- Mini visuals per persona ---- */

function StatusBadge({ status }: { status: string }) {
  if (status === "WINNING") {
    return (
      <span
        className="font-body text-[9px] font-bold tracking-[0.08em] px-2 py-[3px] rounded-full inline-flex items-center gap-1"
        style={{ color: "var(--accent)", background: "rgba(0,255,106,0.1)", border: "1px solid rgba(0,255,106,0.2)" }}
      >
        {status}
      </span>
    );
  }

  if (status === "TESTING") {
    return (
      <span
        className="font-body text-[9px] font-bold tracking-[0.08em] px-2 py-[3px] rounded-full inline-flex items-center gap-[5px]"
        style={{ color: "var(--fg-variant)", background: "var(--surface-high)", border: "1px solid var(--border-default)" }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" className="ecomm-spinner" style={{ flexShrink: 0 }}>
          <circle cx="5" cy="5" r="3.5" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" />
          <circle cx="5" cy="5" r="3.5" fill="none" stroke="var(--fg-variant)" strokeWidth="1.5" strokeDasharray="8 14" strokeLinecap="round" />
        </svg>
        {status}
      </span>
    );
  }

  if (status === "RENDERING") {
    return (
      <span
        className="font-body text-[9px] font-bold tracking-[0.08em] px-2 py-[3px] rounded-full inline-flex items-center gap-[3px] ecomm-rendering-badge"
        style={{ color: "var(--muted)", background: "var(--surface-high)", border: "1px solid var(--border-default)" }}
      >
        RENDERING
        <span className="ecomm-ellipsis">
          <span className="ecomm-dot">.</span><span className="ecomm-dot">.</span><span className="ecomm-dot">.</span>
        </span>
      </span>
    );
  }

  /* QUEUED */
  return (
    <span
      className="font-body text-[9px] font-bold tracking-[0.08em] px-2 py-[3px] rounded-full inline-flex items-center gap-[5px]"
      style={{ color: "var(--muted-2)", background: "var(--surface-high)", border: "1px solid var(--border-default)" }}
    >
      <span
        className="inline-block w-[6px] h-[6px] rounded-full"
        style={{ background: "var(--border-strong)" }}
      />
      {status}
    </span>
  );
}

function EcommVisual() {
  const rows = [
    { label: "Hook · POV unboxing", status: "WINNING", thumb: "/actors/amara.webp" },
    { label: "Hook · Did I get scammed?", status: "TESTING", thumb: "/actors/dayo.webp" },
    { label: "Hook · 30-day results", status: "TESTING", thumb: "/actors/ava.webp" },
    { label: "Hook · Founder explains", status: "RENDERING", thumb: "/actors/nadia.webp" },
    { label: "Hook · Comparison vs X", status: "QUEUED", thumb: "/actors/jace.webp" },
  ];
  return (
    <div className="absolute inset-0 p-[22px] flex flex-col gap-3">
      <div className="flex justify-between items-center">
        <span className="font-body text-[11px] font-semibold tracking-[0.1em] text-[var(--muted-4)] uppercase">Creative pipeline · This week</span>
        <span className="font-body text-[11px] text-[var(--muted)]">Mon 9:14am</span>
      </div>
      <div className="flex flex-col gap-2 flex-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3 px-2.5 py-2 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px]">
            <div className="w-9 h-9 rounded-[6px] overflow-hidden flex-none">
              <img src={row.thumb} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="font-body text-xs font-medium text-[var(--fg)] flex-1 min-w-0 truncate">{row.label}</div>
            <StatusBadge status={row.status} />
          </div>
        ))}
      </div>
      <div className="font-body text-[11px] text-[var(--muted)] text-center">+ 3 more queued for tomorrow</div>
    </div>
  );
}

function SellersVisual() {
  return (
    <div className="absolute inset-0 p-[22px] flex gap-4">
      <div className="w-[160px] flex-none rounded-2xl overflow-hidden relative border border-[var(--border-default)]">
        <img src="/actors/claire.webp" alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7), transparent 50%)" }} />
        <div className="absolute top-2.5 left-2.5 px-2 py-[3px] bg-[rgba(255,68,68,0.92)] rounded-full font-body text-[9px] font-bold tracking-[0.1em] text-white">SOLD OUT</div>
        <div className="absolute left-3 right-3 bottom-3.5">
          <div className="font-display font-bold text-[13px] text-white leading-[1.2]">&ldquo;POV: I tried it for 30 days&rdquo;</div>
          <div className="font-body text-[10px] text-white/75 mt-1">500K views · 1d</div>
        </div>
      </div>
      <div className="flex-1 flex flex-col gap-3">
        <div className="p-3.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl">
          <div className="font-body text-[10px] font-bold tracking-[0.1em] text-[var(--muted)] uppercase">Units sold · 24h</div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-display font-bold text-[32px] tracking-[-0.02em] text-[var(--fg)]">8,472</span>
            <span className="font-body text-xs text-[var(--accent)] font-bold">+1,840%</span>
          </div>
        </div>
        <div className="p-3.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl flex-1 flex flex-col gap-2">
          <div className="font-body text-[10px] font-bold tracking-[0.1em] text-[var(--muted)] uppercase">Views · last 7d</div>
          <svg viewBox="0 0 160 50" className="w-full flex-1" preserveAspectRatio="none">
            <path d="M0,42 L20,40 L40,38 L60,36 L80,28 L100,8 L120,12 L140,6 L160,4" stroke="var(--accent)" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M0,42 L20,40 L40,38 L60,36 L80,28 L100,8 L120,12 L140,6 L160,4 L160,50 L0,50 Z" fill="rgba(0,255,106,0.08)" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function AffiliatesVisual() {
  const faces = ["/actors/quinn.webp", "/actors/marcus.webp", "/actors/ivy.webp", "/actors/sage.webp", "/actors/nia.webp"];
  const promos = [
    { title: "Glow Serum",     brand: "lumeflo",     commission: "12%", views: "1.2M views" },
    { title: "Pro Whey Stack", brand: "OBVIUS",      commission: "18%", views: "840K views" },
    { title: "Linen Tee",     brand: "Halo / Co.",  commission: "8%",  views: "510K views" },
  ];
  return (
    <div className="absolute inset-0 p-[22px] flex flex-col gap-4">
      {/* You, multiplied — face stack */}
      <div className="p-3.5 px-4 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[14px] flex items-center gap-3.5">
        <div className="flex flex-col gap-1">
          <div className="font-body text-[10px] font-bold tracking-[0.12em] text-[var(--muted-4)] uppercase">You, multiplied</div>
          <div className="font-display font-bold text-[18px] tracking-[-0.02em] text-[var(--fg)] leading-none">Your face + 50 more</div>
        </div>
        <div className="flex-1" />
        <div className="flex items-center">
          {/* YOU chip */}
          <div className="w-9 h-9 rounded-full bg-[var(--bg)] border-2 border-[var(--accent)] flex items-center justify-center font-body text-[10px] font-bold tracking-[0.08em] text-[var(--accent)] relative z-[6]" style={{ boxShadow: "0 0 0 3px rgba(0,255,106,0.18)" }}>YOU</div>
          {faces.map((src, i) => (
            <div key={i} className="w-9 h-9 rounded-full overflow-hidden border-2 border-[var(--surface-low)] -ml-2.5 relative" style={{ zIndex: 5 - i }}>
              <img src={src} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
          <div className="w-9 h-9 rounded-full bg-[var(--surface-high)] border-2 border-[var(--surface-low)] -ml-2.5 flex items-center justify-center font-body text-[10px] font-bold text-[var(--fg-variant)]">+45</div>
        </div>
      </div>

      {/* Products you're promoting */}
      <div className="flex flex-col gap-2 flex-1">
        <div className="font-body text-[10px] font-bold tracking-[0.12em] text-[var(--muted-4)] uppercase">Products you&apos;re promoting</div>
        {promos.map((p, i) => (
          <div key={p.title} className="py-2.5 px-3 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl flex items-center gap-3">
            <div className="flex items-center flex-none">
              {i === 1 ? (
                <div className="w-[26px] h-[26px] rounded-full bg-[var(--bg)] border-[1.5px] border-[var(--accent)] flex items-center justify-center font-body text-[8px] font-bold tracking-[0.06em] text-[var(--accent)]">YOU</div>
              ) : (
                <>
                  <div className="w-[26px] h-[26px] rounded-full overflow-hidden border-[1.5px] border-[var(--surface-low)]">
                    <img src={faces[(i * 2) % faces.length]} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="w-[26px] h-[26px] rounded-full overflow-hidden border-[1.5px] border-[var(--surface-low)] -ml-2">
                    <img src={faces[(i * 2 + 1) % faces.length]} alt="" className="w-full h-full object-cover" />
                  </div>
                </>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-body text-xs font-semibold text-[var(--fg)] truncate">{p.title}</div>
              <div className="font-body text-[10px] text-[var(--muted)]">{p.brand} · {p.commission} commission · {p.views}</div>
            </div>
            <span className="inline-flex items-center gap-[5px] px-2 py-[3px] bg-[rgba(0,255,106,0.1)] border border-[rgba(0,255,106,0.22)] rounded-full font-body text-[9px] font-bold tracking-[0.08em] text-[var(--accent)]">
              <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
              LIVE
            </span>
          </div>
        ))}
        {/* Add product link */}
        <div className="py-2.5 px-3 border border-dashed border-[var(--border-strong)] rounded-xl flex items-center gap-2.5 font-body text-[11px] text-[var(--muted)]">
          <span className="material-symbols-outlined text-[14px]">add</span>
          Paste any product link to start
        </div>
      </div>

      {/* No camera footer */}
      <div className="p-3.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[var(--surface-high)] flex items-center justify-center border border-[var(--border-default)]">
          <span className="material-symbols-outlined text-[22px] text-[var(--muted)]">videocam_off</span>
        </div>
        <div>
          <div className="font-display font-bold text-sm text-[var(--fg)] tracking-[-0.01em]">No camera. No samples.</div>
          <div className="font-body text-[11px] text-[var(--muted)] mt-0.5">Use your own face — or any of 50+.</div>
        </div>
      </div>
    </div>
  );
}

function AgenciesVisual() {
  return (
    <div className="absolute inset-0 p-[22px] flex flex-col gap-3.5">
      <div className="flex justify-between items-center">
        <span className="font-body text-[11px] font-bold tracking-[0.1em] text-[var(--muted-4)] uppercase">Margin · Q4 client</span>
        <span className="font-body text-[11px] font-bold text-[var(--accent)] px-2 py-[3px] bg-[rgba(0,255,106,0.1)] border border-[rgba(0,255,106,0.2)] rounded-full">+38%</span>
      </div>
      <div className="flex-1 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl p-4 relative">
        <svg viewBox="0 0 320 140" className="w-full h-full" preserveAspectRatio="none">
          {[0,1,2,3].map((i) => (<line key={i} x1="0" x2="320" y1={i * 35 + 5} y2={i * 35 + 5} stroke="var(--border-default)" strokeWidth="0.5" />))}
          <path d="M0,40 L40,40 L80,38 L120,38 L160,36 L200,36 L240,34 L280,34 L320,32" stroke="var(--fg-variant)" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M0,80 L40,82 L80,78 L120,72 L160,55 L200,42 L240,34 L280,30 L320,28" stroke="var(--accent)" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M0,40 L40,40 L80,38 L120,38 L160,36 L200,36 L240,34 L280,34 L320,32 L320,28 L280,30 L240,34 L200,42 L160,55 L120,72 L80,78 L40,82 L0,80 Z" fill="rgba(0,255,106,0.06)" />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px]">
          <div className="font-body text-[10px] text-[var(--muted)] tracking-[0.08em] uppercase">Output</div>
          <div className="font-display font-bold text-[22px] text-[var(--fg)] tracking-[-0.02em] mt-0.5">5.2× more</div>
        </div>
        <div className="p-3 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px]">
          <div className="font-body text-[10px] text-[var(--muted)] tracking-[0.08em] uppercase">Headcount</div>
          <div className="font-display font-bold text-[22px] text-[var(--fg)] tracking-[-0.02em] mt-0.5">Unchanged</div>
        </div>
      </div>
    </div>
  );
}

const VISUALS: Record<string, React.FC> = {
  ecomm: EcommVisual,
  sellers: SellersVisual,
  affiliates: AffiliatesVisual,
  agencies: AgenciesVisual,
};

export default function WhoItsForSection() {
  const [active, setActive] = useState("ecomm");
  const persona = PERSONAS.find((p) => p.id === active)!;
  const Visual = VISUALS[active];

  return (
    <section id="who-its-for" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-14 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">Who it&apos;s for</span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          We get it. We see you.
        </h2>
      </div>

      {/* Segmented control */}
      <div className="lp-segmented-wrap max-w-[1280px] mx-auto mb-7 px-6 md:px-14 flex justify-center">
        <div role="tablist" className="lp-segmented inline-flex bg-[var(--surface)] border border-[var(--border-default)] rounded-full p-1 gap-0.5">
          {PERSONAS.map((p) => (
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
            <Visual />
          </div>
        </div>
      </div>
    </section>
  );
}
