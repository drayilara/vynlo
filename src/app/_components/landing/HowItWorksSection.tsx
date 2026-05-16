"use client";
/* eslint-disable @next/next/no-img-element */

import { memo, useState, useRef, useEffect } from "react";
import { motion, useMotionValue, useAnimationFrame } from "framer-motion";

const StepCard = memo(function StepCard({ n, title, body, children }: { n: number; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="lp-step-card bg-[var(--surface)] border border-[var(--border-default)] rounded-3xl p-6 flex flex-col gap-[18px] min-h-[460px] relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2 flex-1">
          <span className="font-body text-[10px] font-bold tracking-[0.14em] text-[var(--muted)]">
            STEP 0{n}
          </span>
          <div className="font-display font-bold text-[22px] leading-[1.15] tracking-[-0.02em] text-[var(--fg)]">
            {title}
          </div>
          <div className="font-body text-[13px] leading-[1.5] text-[var(--fg-variant)]">{body}</div>
        </div>
        <div className="w-[30px] h-[30px] rounded-full bg-[var(--surface-high)] border border-[var(--border-default)] flex items-center justify-center font-display font-bold text-xs text-[var(--fg-variant)]">
          {n}
        </div>
      </div>
      <div className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-2xl relative overflow-hidden">
        {children}
      </div>
    </div>
  );
});

function Step1Mockup() {
  return (
    <div className="absolute inset-0 p-[18px] flex flex-col gap-3">
      <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Product</div>
      <div className="flex-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-low)] flex items-center justify-center p-4 relative">
        <div className="w-[110px] h-[110px] rounded-xl overflow-hidden bg-[var(--surface-high)] border border-[var(--border-default)]">
          <img src="/landing_page_product.jpg" alt="" className="w-full h-full object-cover" />
        </div>
      </div>
      <div className="flex items-center gap-2.5 px-3 py-2.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px]">
        <span className="material-symbols-outlined text-[18px] text-[var(--fg-variant)]">image</span>
        <div className="flex-1 min-w-0">
          <div className="font-body text-xs font-semibold text-[var(--fg)] truncate">product-front.png</div>
          <div className="font-body text-[10px] text-[var(--muted)]">2.4 MB · Uploaded</div>
        </div>
        <span className="material-symbols-outlined text-[16px] text-[var(--accent)]">check_circle</span>
      </div>
    </div>
  );
}

/* ---- Scrolling actor column for Step 2 ---- */
const COL1_IMGS = [
  "/actors/amara.webp",
  "/actors/dayo.webp",
  "/actors/claire.webp",
];
const COL2_IMGS = [
  "/actors/ivy.webp",
  "/actors/ava.webp",
  "/actors/quinn.webp",
];
const COL3_IMGS = [
  "/actors/sage.webp",
  "/actors/jace.webp",
  "/actors/nadia.webp",
];

const SCROLL_SPEED = 30; /* px per second */

function ScrollingColumn({
  images,
  direction,
  paused,
}: {
  images: string[];
  direction: "up" | "down";
  paused: boolean;
}) {
  const tripled = [...images, ...images, ...images];
  const y = useMotionValue(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  /* Set the "down" column's start position once the track is measured */
  useEffect(() => {
    if (direction === "down" && trackRef.current && !initialized.current) {
      const oneSetH = trackRef.current.scrollHeight / 3;
      y.set(-oneSetH);
      initialized.current = true;
    }
  });

  useAnimationFrame((_, delta) => {
    if (paused || !trackRef.current) return;
    const oneSetH = trackRef.current.scrollHeight / 3;
    const sign = direction === "up" ? -1 : 1;
    let next = y.get() + sign * SCROLL_SPEED * (delta / 1000);

    /* wrap seamlessly around one-set boundary */
    if (direction === "up" && next <= -oneSetH) next += oneSetH;
    if (direction === "down" && next >= 0) next -= oneSetH;
    y.set(next);
  });

  return (
    <div className="relative overflow-hidden flex-1 rounded-[10px]">
      <motion.div
        ref={trackRef}
        style={{ y, display: "flex", flexDirection: "column", gap: 8 }}
      >
        {tripled.map((src, i) => (
          <div
            key={`${i}-${src}`}
            className="rounded-[10px] overflow-hidden relative flex-shrink-0"
            style={{
              aspectRatio: "3 / 4",
              border: "1px solid var(--border-default)",
            }}
          >
            <img src={src} alt="" className="w-full h-full object-cover" />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

function Step2Mockup() {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="absolute inset-0 p-[18px] flex flex-col gap-3"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex justify-between items-center">
        <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Actor</div>
        <div className="font-body text-[10px] text-[var(--muted)]">50+</div>
      </div>
      <div className="flex gap-2 flex-1 overflow-hidden">
        <ScrollingColumn images={COL1_IMGS} direction="up" paused={hovered} />
        {/* Middle column — static */}
        <div className="flex flex-col gap-2 flex-1">
          {COL2_IMGS.map((src, i) => {
            const isSelected = i === 1;
            return (
              <div
                key={i}
                className="rounded-[10px] overflow-hidden relative flex-1"
                style={{
                  border: isSelected ? "2px solid var(--accent)" : "1px solid var(--border-default)",
                  boxShadow: isSelected ? "0 0 0 4px rgba(0,255,106,0.12)" : "none",
                }}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
                {isSelected && (
                  <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent)] flex items-center justify-center overflow-hidden">
                    <span
                      className="material-symbols-outlined text-[var(--on-accent)] font-bold"
                      style={{ fontSize: 12, lineHeight: 1 }}
                    >
                      check
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <ScrollingColumn images={COL3_IMGS} direction="down" paused={hovered} />
      </div>
      <div className="flex items-center gap-2 px-2.5 py-2 bg-[var(--surface-low)] border border-dashed border-[var(--border-strong)] rounded-[10px] font-body text-[11px] font-semibold text-[var(--fg-variant)]">
        <span className="material-symbols-outlined text-[14px]">upload</span>
        Upload your own
      </div>
    </div>
  );
}

/* ---- Typewriter effect for Step 3 ---- */
const SCRIPT_LINES = [
  { label: "HOOK", text: "My skin was dull until I tried this." },
  { label: "PROBLEM", text: "Damaged barrier. Nothing worked." },
  { label: "SOLUTION", text: "BYOMA fixed it in two weeks." },
];

const CHAR_DELAY = 40;   /* ms per character */
const LINE_PAUSE = 600;  /* ms pause between lines */
const RESTART_PAUSE = 2500; /* ms pause before restarting */

function useTypewriter() {
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const currentLine = SCRIPT_LINES[lineIdx];
    if (!currentLine) return;

    if (charIdx < currentLine.text.length) {
      /* Still typing current line */
      timerRef.current = setTimeout(() => setCharIdx((c) => c + 1), CHAR_DELAY);
    } else if (lineIdx < SCRIPT_LINES.length - 1) {
      /* Move to next line after a pause */
      timerRef.current = setTimeout(() => {
        setLineIdx((l) => l + 1);
        setCharIdx(0);
      }, LINE_PAUSE);
    } else {
      /* All lines done — restart after a longer pause */
      timerRef.current = setTimeout(() => {
        setLineIdx(0);
        setCharIdx(0);
      }, RESTART_PAUSE);
    }

    return () => clearTimeout(timerRef.current);
  }, [lineIdx, charIdx]);

  return { lineIdx, charIdx };
}

function Step3Mockup() {
  const { lineIdx, charIdx } = useTypewriter();

  return (
    <div className="absolute inset-0 p-[18px] flex flex-col gap-3">
      <div className="flex justify-between items-center">
        <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Script</div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface-high)] border border-[var(--border-default)] font-body text-[10px] font-semibold text-[var(--fg)]">
          <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
          AUTO-WRITE
        </div>
      </div>
      <div className="flex-1 rounded-xl bg-[var(--surface-low)] border border-[var(--border-default)] p-3.5 font-body text-xs leading-[1.55] text-[var(--fg-variant)] flex flex-col gap-2.5">
        {SCRIPT_LINES.map((line, i) => {
          if (i > lineIdx) return null;
          const isActive = i === lineIdx;
          const visibleText = isActive ? line.text.slice(0, charIdx) : line.text;

          return (
            <div key={line.label}>
              <span className="text-[var(--accent)] font-bold mr-1.5">{line.label}</span>
              {visibleText}
              {isActive && (
                <span
                  className="inline-block w-[5px] h-[11px] ml-0.5 bg-[var(--fg)] align-middle"
                  style={{ animation: "vynlo-pulse 1s step-end infinite" }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-[1fr_1fr] gap-2">
        <div className="px-3 py-2.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px] font-body text-[11px] text-[var(--fg-variant)] flex items-center justify-center gap-1.5">
          <span className="material-symbols-outlined text-[14px] text-[var(--muted)]">edit</span>
          Edit
        </div>
        <div className="px-3 py-2.5 bg-[var(--surface-highest)] border border-[var(--border-default)] rounded-[10px] font-body text-[11px] font-semibold text-[var(--fg)] flex items-center justify-center gap-1.5">
          <span className="material-symbols-outlined text-[14px] text-[var(--accent)]">auto_awesome</span>
          Regenerate
        </div>
      </div>
    </div>
  );
}

function Step4Mockup() {
  return (
    <div className="absolute inset-0 p-[18px] flex flex-col gap-3">
      <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Output</div>
      <div className="flex-1 rounded-xl overflow-hidden relative" style={{ border: "1px solid rgba(0,255,106,0.25)", boxShadow: "var(--glow-green-sm)" }}>
        <img src="/actors/ava-byoma.png" alt="" className="w-full h-full object-cover" />
        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-[5px] px-2 py-[3px] bg-[rgba(0,0,0,0.55)] backdrop-blur-lg rounded-full font-body text-[9px] font-bold tracking-[0.08em] text-[var(--accent)]">
          <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
          READY · 0:30
        </div>
        <div className="absolute bottom-2.5 left-2.5 right-2.5 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="w-full h-full bg-[var(--accent)]" />
        </div>
      </div>
      <button className="bg-[var(--accent)] text-[var(--on-accent)] border-none px-3.5 py-3 rounded-xl font-body text-[13px] font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-[var(--glow-cta)]">
        <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
        Generate
      </button>
    </div>
  );
}

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">
          How it works
        </span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          Four steps to your next UGC creative.
        </h2>
        <p className="lp-sub mt-[18px] mx-auto font-body text-lg text-[var(--fg-variant)] max-w-[580px] leading-[1.55]">
          No camera, no creators, no waiting. Just your product, an actor, and a script.
        </p>
      </div>
      <div className="lp-cols-4 lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-4 gap-[18px]">
        <StepCard n={1} title="Add your product" body="Drop in a photo or upload the source file.">
          <Step1Mockup />
        </StepCard>
        <StepCard n={2} title="Pick an actor" body="Choose from 50+ AI actors — or upload your own.">
          <Step2Mockup />
        </StepCard>
        <StepCard n={3} title="Write the script" body="Type your own, or let Vynlo write a converting one.">
          <Step3Mockup />
        </StepCard>
        <StepCard n={4} title="Hit Generate" body="Watch your ad get ready in under five minutes.">
          <Step4Mockup />
        </StepCard>
      </div>
    </section>
  );
}
