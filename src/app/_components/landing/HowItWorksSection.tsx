"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useRef, useEffect } from "react";
import { motion, useMotionValue, useAnimationFrame, useInView, useReducedMotion } from "framer-motion";

/* Per-step durations for the choreographed session loop */
const STEP_DURATIONS = [2800, 2800, 4500, 3500];

function StepCard({
  n,
  title,
  body,
  active,
  onHover,
  children,
}: {
  n: number;
  title: string;
  body: string;
  active: boolean;
  onHover: (step: number | null) => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="lp-step-card bg-[var(--surface)] rounded-3xl p-6 flex flex-col gap-[18px] min-h-[460px] relative overflow-hidden"
      style={{
        border: active ? "1px solid rgba(0,255,106,0.25)" : "1px solid var(--border-default)",
        transition: "border-color 300ms ease-out",
      }}
      onMouseEnter={() => onHover(n - 1)}
      onMouseLeave={() => onHover(null)}
    >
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
        <div
          className="w-[30px] h-[30px] rounded-full flex items-center justify-center font-display font-bold text-xs"
          style={{
            background: active ? "rgba(0,255,106,0.12)" : "var(--surface-high)",
            border: active ? "1px solid rgba(0,255,106,0.3)" : "1px solid var(--border-default)",
            color: active ? "var(--accent)" : "var(--fg-variant)",
            transition: "background 300ms, border-color 300ms, color 300ms",
          }}
        >
          {n}
        </div>
      </div>
      <div
        className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-2xl relative overflow-hidden"
        style={{ opacity: active ? 1 : 0.78, transition: "opacity 300ms ease-out" }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---- Step 1: upload replays on activation ---- */
function Step1Mockup({ active }: { active: boolean }) {
  return (
    <div className="absolute inset-0 p-[18px] flex flex-col gap-3">
      <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Product</div>
      <div className="flex-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-low)] flex items-center justify-center p-4 relative">
        <div className="w-[110px] h-[110px] rounded-xl overflow-hidden bg-[var(--surface-high)] border border-[var(--border-default)]">
          <img src="/landing_page_product.jpg" alt="" className="w-full h-full object-cover" />
        </div>
      </div>
      <div className="relative flex items-center gap-2.5 px-3 py-2.5 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[10px] overflow-hidden">
        <span className="material-symbols-outlined text-[18px] text-[var(--fg-variant)]">image</span>
        <div className="flex-1 min-w-0">
          <div className="font-body text-xs font-semibold text-[var(--fg)] truncate">product-front.png</div>
          <div className="font-body text-[10px] text-[var(--muted)]">2.4 MB · Uploaded</div>
        </div>
        {active ? (
          <motion.span
            key="check-run"
            className="material-symbols-outlined text-[16px] text-[var(--accent)]"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 18, delay: 1.5 }}
          >
            check_circle
          </motion.span>
        ) : (
          <span className="material-symbols-outlined text-[16px] text-[var(--accent)]">check_circle</span>
        )}
        {active && (
          <motion.div
            key="bar-run"
            className="absolute bottom-0 left-0 h-[2px] bg-[var(--accent)]"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.4, delay: 0.2, ease: "easeInOut" }}
          />
        )}
      </div>
    </div>
  );
}

/* ---- Scrolling actor column for Step 2 ---- */
const COL1_IMGS = ["/actors/amara.webp", "/actors/dayo.webp", "/actors/claire.webp"];
const COL2_IMGS = ["/actors/ivy.webp", "/actors/ava.webp", "/actors/quinn.webp"];
const COL3_IMGS = ["/actors/sage.webp", "/actors/jace.webp", "/actors/nadia.webp"];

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

/* ---- Step 2: selection pops on activation ---- */
function Step2Mockup({ active }: { active: boolean }) {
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
                style={{ border: "1px solid var(--border-default)" }}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
                {isSelected && (
                  <motion.div
                    key={active ? "sel-run" : "sel-idle"}
                    className="absolute inset-0 rounded-[10px] pointer-events-none"
                    style={{
                      border: "2px solid var(--accent)",
                      boxShadow: "0 0 0 4px rgba(0,255,106,0.12)",
                    }}
                    initial={active ? { opacity: 0, scale: 1.08 } : false}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20, delay: active ? 1.0 : 0 }}
                  />
                )}
                {isSelected && (
                  <motion.div
                    key={active ? "check-run" : "check-idle"}
                    className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent)] flex items-center justify-center overflow-hidden"
                    initial={active ? { scale: 0 } : false}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 16, delay: active ? 1.25 : 0 }}
                  >
                    <span
                      className="material-symbols-outlined text-[var(--on-accent)] font-bold"
                      style={{ fontSize: 12, lineHeight: 1 }}
                    >
                      check
                    </span>
                  </motion.div>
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

/* ---- Typewriter effect for Step 3 (types only on its turn) ---- */
const SCRIPT_LINES = [
  { label: "HOOK", text: "My skin was dull until I tried this." },
  { label: "PROBLEM", text: "Damaged barrier. Nothing worked." },
  { label: "SOLUTION", text: "BYOMA fixed it in two weeks." },
];

const CHAR_DELAY = 30;  /* ms per character */
const LINE_PAUSE = 450; /* ms pause between lines */

function useTypewriter(active: boolean) {
  const lastLine = SCRIPT_LINES.length - 1;
  const [lineIdx, setLineIdx] = useState(lastLine);
  const [charIdx, setCharIdx] = useState(SCRIPT_LINES[lastLine].text.length);

  /* Reset and type on activation; show completed script when idle */
  useEffect(() => {
    const t = setTimeout(() => {
      if (active) {
        setLineIdx(0);
        setCharIdx(0);
      } else {
        setLineIdx(lastLine);
        setCharIdx(SCRIPT_LINES[lastLine].text.length);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [active, lastLine]);

  useEffect(() => {
    if (!active) return;
    const currentLine = SCRIPT_LINES[lineIdx];
    if (!currentLine) return;

    let t: ReturnType<typeof setTimeout> | undefined;
    if (charIdx < currentLine.text.length) {
      t = setTimeout(() => setCharIdx((c) => c + 1), CHAR_DELAY);
    } else if (lineIdx < lastLine) {
      t = setTimeout(() => {
        setLineIdx((l) => l + 1);
        setCharIdx(0);
      }, LINE_PAUSE);
    }
    /* done — hold; the orchestrator moves the story along */
    return () => clearTimeout(t);
  }, [active, lineIdx, charIdx, lastLine]);

  return { lineIdx, charIdx };
}

function Step3Mockup({ active }: { active: boolean }) {
  const { lineIdx, charIdx } = useTypewriter(active);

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
              {isActive && active && (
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

/* ---- Step 4: render fills, flips READY, button pulses ---- */
function Step4Mockup({ active }: { active: boolean }) {
  return (
    <div className="absolute inset-0 p-[18px] flex flex-col gap-3">
      <div className="font-body text-[11px] font-semibold text-[var(--muted-4)] tracking-[0.06em] uppercase">Output</div>
      <div className="flex-1 rounded-xl overflow-hidden relative" style={{ border: "1px solid rgba(0,255,106,0.25)", boxShadow: "var(--glow-green-sm)" }}>
        <img src="/actors/ava-byoma.png" alt="" className="w-full h-full object-cover" />
        {active ? (
          <div key="badges-run" className="absolute top-2.5 left-2.5">
            <motion.div
              className="inline-flex items-center gap-[5px] px-2 py-[3px] bg-[rgba(0,0,0,0.55)] backdrop-blur-lg rounded-full font-body text-[9px] font-bold tracking-[0.08em] text-[var(--muted-4)]"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.2, delay: 2.6 }}
            >
              <span className="w-[5px] h-[5px] rounded-full bg-[var(--muted-4)]" style={{ animation: "vynlo-pulse 1s step-end infinite" }} />
              RENDERING
            </motion.div>
            <motion.div
              className="absolute top-0 left-0 inline-flex items-center gap-[5px] px-2 py-[3px] bg-[rgba(0,0,0,0.55)] backdrop-blur-lg rounded-full font-body text-[9px] font-bold tracking-[0.08em] text-[var(--accent)] whitespace-nowrap"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, delay: 2.6 }}
            >
              <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
              READY · 0:30
            </motion.div>
          </div>
        ) : (
          <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-[5px] px-2 py-[3px] bg-[rgba(0,0,0,0.55)] backdrop-blur-lg rounded-full font-body text-[9px] font-bold tracking-[0.08em] text-[var(--accent)]">
            <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
            READY · 0:30
          </div>
        )}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 h-1 rounded-full bg-white/15 overflow-hidden">
          {active ? (
            <motion.div
              key="fill-run"
              className="h-full bg-[var(--accent)]"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 2.4, delay: 0.2, ease: "easeInOut" }}
            />
          ) : (
            <div className="w-full h-full bg-[var(--accent)]" />
          )}
        </div>
      </div>
      <motion.button
        className="bg-[var(--accent)] text-[var(--on-accent)] border-none px-3.5 py-3 rounded-xl font-body text-[13px] font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-[var(--glow-cta)]"
        animate={active ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={active ? { duration: 0.5, delay: 2.8 } : { duration: 0.2 }}
      >
        <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
        Generate
      </motion.button>
    </div>
  );
}

const STEPS = [
  { title: "Drop your product", body: "Any photo works.", Mockup: Step1Mockup },
  { title: "Pick a face", body: "50+ actors, or upload your own.", Mockup: Step2Mockup },
  { title: "Get a script", body: "Vynlo writes it. You tweak it.", Mockup: Step3Mockup },
  { title: "Hit Generate", body: "Your ad in under five minutes.", Mockup: Step4Mockup },
];

export default function HowItWorksSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduceMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [hoverStep, setHoverStep] = useState<number | null>(null);

  const running = inView && !reduceMotion;
  const current = reduceMotion ? -1 : hoverStep ?? activeStep;

  /* Auto-advance the session loop; hover pauses it */
  useEffect(() => {
    if (!running || hoverStep !== null) return;
    const t = setTimeout(
      () => setActiveStep((s) => (s + 1) % STEPS.length),
      STEP_DURATIONS[activeStep],
    );
    return () => clearTimeout(t);
  }, [running, hoverStep, activeStep]);

  /* Restart the story from step 1 whenever the section re-enters the viewport */
  useEffect(() => {
    if (inView) return;
    const t = setTimeout(() => setActiveStep(0), 0);
    return () => clearTimeout(t);
  }, [inView]);

  return (
    <section id="how-it-works" className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">
          How it works
        </span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          Product in. Ad out.
        </h2>
        <p className="lp-sub mt-[18px] mx-auto font-body text-lg text-[var(--fg-variant)] max-w-[580px] leading-[1.55]">
          No camera. No creators. No waiting.
        </p>
      </div>

      <div ref={ref}>
        {/* Session progress strip */}
        <div className="hidden md:grid grid-cols-4 gap-[18px] lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 mb-4">
          {STEPS.map((_, i) => (
            <div key={i} className="h-[3px] rounded-full bg-[var(--surface-high)] overflow-hidden">
              {reduceMotion || i < current ? (
                <div className="w-full h-full bg-[var(--accent)]" style={{ opacity: reduceMotion ? 0.5 : 1 }} />
              ) : i === current ? (
                <motion.div
                  key={`seg-${i}-${activeStep}-${hoverStep}`}
                  className="h-full bg-[var(--accent)]"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: STEP_DURATIONS[i] / 1000, ease: "linear" }}
                />
              ) : null}
            </div>
          ))}
        </div>

        <div className="lp-cols-4 lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-4 gap-[18px]">
          {STEPS.map((step, i) => {
            const { Mockup } = step;
            const active = current === i;
            return (
              <StepCard
                key={step.title}
                n={i + 1}
                title={step.title}
                body={step.body}
                active={active}
                onHover={setHoverStep}
              >
                <Mockup active={active} />
              </StepCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
