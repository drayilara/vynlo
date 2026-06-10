"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { BsRocketFill } from "react-icons/bs";

const SWEEP_PERIOD_S = 8;

const TAGS = [
  { text: "Video", icon: "videocam", angle: -155, dist: 200, sub: "0:18 · Vertical" },
  { text: "Image", icon: "image", angle: -25, dist: 200, sub: "9:16 · Product stills" },
  { text: "Actor", icon: "face", angle: 155, dist: 245, sub: "50+ faces" },
  { text: "Script", icon: "auto_awesome", angle: 25, dist: 245, sub: "AI auto-write" },
  { text: "AI Models", icon: "hub", angle: -90, dist: 280, sub: "Seedance · Kling · Veo" },
  { text: "Lip Sync", icon: "mic", angle: 90, dist: 280, sub: "Any voice" },
];

const RING_RADII = [80, 160, 240, 320, 400];
const CHIP_ORBITS = [200, 245, 280];

/** Math angle (cos/sin, -90 = top) → clockwise-from-top, matching the sweep beam. */
function sweepDelay(angle: number) {
  return (((angle + 90 + 360) % 360) / 360) * SWEEP_PERIOD_S;
}

export default function Launchpad() {
  const ref = useRef<HTMLDivElement>(null);
  const entered = useInView(ref, { amount: 0.3 });
  const onScreen = useInView(ref, { amount: 0.1 });
  const reduceMotion = useReducedMotion();
  const [live, setLive] = useState(false);
  const [hoverRing, setHoverRing] = useState<number | null>(null);

  // Ambient layer ignites once the docking choreography lands;
  // resets when the section scrolls out so re-entry replays the sequence.
  useEffect(() => {
    const delay = entered ? (reduceMotion ? 400 : 1800) : 0;
    const t = setTimeout(() => setLive(entered), delay);
    return () => clearTimeout(t);
  }, [entered, reduceMotion]);

  // Mouse parallax — desktop pointers only
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 50, damping: 18 });
  const sy = useSpring(my, { stiffness: 50, damping: 18 });
  const ringsX = useTransform(sx, (v) => v * 4);
  const ringsY = useTransform(sy, (v) => v * 4);
  const chipsX = useTransform(sx, (v) => v * 6);
  const chipsY = useTransform(sy, (v) => v * 6);
  const rocketX = useTransform(sx, (v) => v * 2);
  const rocketY = useTransform(sy, (v) => v * 2);

  const parallaxOk = useRef(false);
  useEffect(() => {
    parallaxOk.current =
      !reduceMotion && window.matchMedia("(pointer: fine) and (min-width: 769px)").matches;
  }, [reduceMotion]);

  function handleMouseMove(e: React.MouseEvent) {
    if (!parallaxOk.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mx.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
    my.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
  }

  function handleMouseLeave() {
    mx.set(0);
    my.set(0);
  }

  const chipSpring = reduceMotion
    ? { duration: 0.4 }
    : { type: "spring" as const, stiffness: 170, damping: 22 };

  return (
    <div
      ref={ref}
      className={`lp-launchpad relative h-[700px] mt-0 flex items-center justify-center${onScreen ? "" : " lp-paused"}`}
      style={{ isolation: "isolate" }}
      data-live={live || undefined}
      data-ring={hoverRing ?? undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Radial backdrop */}
      <div
        className="absolute left-1/2 top-1/2 w-[1000px] h-[1000px] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
        style={{ background: "radial-gradient(circle at center, rgba(0,255,106,0.10) 0%, rgba(0,255,106,0.04) 22%, transparent 55%)" }}
      />

      {/* Pulse rings — gated behind data-live */}
      <div className="lp-pulse vynlo-pulse-ring" />
      <div className="lp-pulse vynlo-pulse-ring d1" />
      <div className="lp-pulse vynlo-pulse-ring d2" />

      {/* Concentric rings (parallax layer) */}
      <motion.div className="absolute inset-0 pointer-events-none z-[1]" style={{ x: ringsX, y: ringsY }}>
        <svg
          viewBox="-500 -500 1000 1000"
          className="lp-launchpad-svg absolute left-1/2 top-1/2 w-[700px] h-[700px] -translate-x-1/2 -translate-y-1/2"
        >
          <defs>
            <radialGradient id="ringMask" cx="0" cy="0" r="500" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="55%" stopColor="white" stopOpacity="0.75" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id="fadeMask">
              <rect x="-500" y="-500" width="1000" height="1000" fill="url(#ringMask)" />
            </mask>
          </defs>
          <g mask="url(#fadeMask)">
            {RING_RADII.map((r, i) => (
              <motion.circle
                key={r}
                cx="0"
                cy="0"
                r={r}
                fill="none"
                stroke="rgba(0,255,106,0.35)"
                strokeWidth="1"
                strokeDasharray={i % 2 === 0 ? undefined : "4 6"}
                initial={false}
                animate={
                  entered
                    ? reduceMotion ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
                    : reduceMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }
                }
                transition={
                  entered
                    ? { duration: 0.8, delay: i * 0.12, ease: "easeOut" }
                    : { duration: 0.25, ease: "easeIn" }
                }
              />
            ))}
            {/* Hover orbit highlights — one per chip orbit */}
            {CHIP_ORBITS.map((r) => (
              <circle
                key={`hl-${r}`}
                className="lp-orbit-hl"
                data-r={r}
                cx="0"
                cy="0"
                r={r}
                fill="none"
                stroke="rgba(0,255,106,0.55)"
                strokeWidth="1"
              />
            ))}
            <motion.line
              x1="-460" y1="0" x2="460" y2="0"
              stroke="rgba(0,255,106,0.12)" strokeWidth="1"
              initial={false}
              animate={{ opacity: entered ? 1 : 0 }}
              transition={entered ? { duration: 0.6, delay: 0.5 } : { duration: 0.25 }}
            />
            <motion.line
              x1="0" y1="-460" x2="0" y2="460"
              stroke="rgba(0,255,106,0.12)" strokeWidth="1"
              initial={false}
              animate={{ opacity: entered ? 1 : 0 }}
              transition={entered ? { duration: 0.6, delay: 0.5 } : { duration: 0.25 }}
            />
          </g>
        </svg>

        {/* Stationary spotlight — shines upward from the rocket onto the heading */}
        <div className="lp-spotlight absolute left-1/2 top-1/2 w-[1200px] h-[1200px] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      </motion.div>

      {/* Exhaust beam */}
      <motion.div
        className="lp-exhaust vynlo-exhaust-anim absolute left-1/2 z-[1] pointer-events-none"
        style={{
          top: "calc(50% + 40px)",
          width: 120,
          height: 360,
          background: "linear-gradient(to bottom, rgba(0,255,106,0.5) 0%, rgba(0,255,106,0.18) 40%, transparent 100%)",
          filter: "blur(20px)",
        }}
        initial={false}
        animate={{ opacity: entered ? 1 : 0 }}
        transition={entered ? { duration: 0.8, delay: 1.2 } : { duration: 0.25 }}
      />

      {/* Rocket (parallax layer) */}
      <motion.div className="relative z-[3]" style={{ x: rocketX, y: rocketY }}>
        <motion.div
          className="lp-rocket-disc vynlo-rocket-anim flex items-center justify-center"
          initial={false}
          animate={
            entered
              ? reduceMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }
              : reduceMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }
          }
          transition={
            entered
              ? reduceMotion
                ? { duration: 0.4 }
                : { type: "spring", stiffness: 140, damping: 16, delay: 1.0 }
              : { duration: 0.25, ease: "easeIn" }
          }
        >
          <BsRocketFill className="text-[var(--accent)]" style={{ fontSize: 88 }} />
        </motion.div>
      </motion.div>

      {/* Capability chips (parallax layer) */}
      <motion.div className="absolute inset-0 z-[2]" style={{ x: chipsX, y: chipsY }}>
        {TAGS.map((tag, i) => {
          const rad = (tag.angle * Math.PI) / 180;
          const x = Math.cos(rad) * tag.dist;
          const y = Math.sin(rad) * tag.dist;
          const orbitIndex = CHIP_ORBITS.indexOf(tag.dist);
          const dockDelay = 0.35 + orbitIndex * 0.18 + (i % 2) * 0.12;
          return (
            <div
              key={tag.text}
              className="absolute"
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: "translate(-50%, -50%)",
              }}
            >
              <motion.div
                initial={false}
                animate={
                  entered
                    ? reduceMotion ? { opacity: 1 } : { x: 0, y: 0, scale: 1, opacity: 1 }
                    : reduceMotion ? { opacity: 0 } : { x: -x, y: -y, scale: 0.6, opacity: 0 }
                }
                transition={
                  entered
                    ? { ...chipSpring, delay: dockDelay }
                    : { duration: 0.22, ease: "easeIn" }
                }
              >
                <div
                  className="lp-launchpad-tag lp-chip flex items-center gap-3 px-4 py-3 rounded-2xl min-w-[120px]"
                  style={{
                    background: "rgba(17,17,17,0.7)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    boxShadow: "0 12px 32px -12px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.04)",
                    ["--ping-delay" as string]: `${sweepDelay(tag.angle).toFixed(2)}s`,
                    ["--drift-dur" as string]: `${(4.8 + i * 0.7).toFixed(1)}s`,
                    ["--drift-delay" as string]: `${(-i * 1.3).toFixed(1)}s`,
                  }}
                  onMouseEnter={() => setHoverRing(tag.dist)}
                  onMouseLeave={() => setHoverRing(null)}
                >
                  <span
                    className="lp-chip-icon flex-none w-8 h-8 rounded-[10px] flex items-center justify-center"
                    style={{
                      background: "rgba(0,255,106,0.1)",
                      border: "1px solid rgba(0,255,106,0.18)",
                    }}
                  >
                    <span className="material-symbols-outlined text-[var(--accent)]" style={{ fontSize: 16 }}>{tag.icon}</span>
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-body text-[13px] font-semibold text-[var(--fg)] leading-tight">{tag.text}</span>
                    <span className="font-body text-[10px] font-medium text-[var(--muted)] tracking-[0.02em] leading-tight">{tag.sub}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
