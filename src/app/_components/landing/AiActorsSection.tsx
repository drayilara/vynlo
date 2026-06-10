"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";

const CARDS = [
  // Top row
  { src: "/actors/ava.webp", name: "Ava", niche: "Beauty", rotate: -5, x: -190, y: -165, size: 180, z: 1 },
  { src: "/actors/amara.webp", name: "Amara", niche: "Beauty", rotate: 3, x: -5, y: -195, size: 205, z: 2 },
  { src: "/actors/dayo.webp", name: "Dayo", niche: "Fitness", rotate: 6, x: 175, y: -155, size: 180, z: 1 },
  // Bottom row
  { src: "/actors/sienna.webp", name: "Sienna", niche: "Fashion", rotate: -6, x: -225, y: 105, size: 175, z: 1 },
  { src: "/actors/mila.webp", name: "Mila", niche: "Beauty", rotate: -2, x: -55, y: 150, size: 215, z: 3 },
  { src: "/actors/harper.webp", name: "Harper", niche: "Skincare", rotate: 3, x: 115, y: 120, size: 190, z: 2 },
  { src: "/actors/quinn.webp", name: "Quinn", niche: "Wellness", rotate: 6, x: 240, y: 85, size: 165, z: 1 },
];

const PARALLAX_BY_Z: Record<number, number> = { 1: 4, 2: 7, 3: 10 };

export default function AiActorsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduceMotion = useReducedMotion();

  // Mouse parallax — desktop pointers only
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 50, damping: 18 });
  const sy = useSpring(my, { stiffness: 50, damping: 18 });
  const px1 = useTransform(sx, (v) => v * PARALLAX_BY_Z[1]);
  const py1 = useTransform(sy, (v) => v * PARALLAX_BY_Z[1]);
  const px2 = useTransform(sx, (v) => v * PARALLAX_BY_Z[2]);
  const py2 = useTransform(sy, (v) => v * PARALLAX_BY_Z[2]);
  const px3 = useTransform(sx, (v) => v * PARALLAX_BY_Z[3]);
  const py3 = useTransform(sy, (v) => v * PARALLAX_BY_Z[3]);
  const parallax = { 1: { x: px1, y: py1 }, 2: { x: px2, y: py2 }, 3: { x: px3, y: py3 } };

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

  return (
    <section className="lp-section-vpad relative py-[120px] border-t border-[var(--border)] overflow-hidden">
      <div
        ref={ref}
        className={`lp-section-pad max-w-[1200px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-[5fr_7fr] items-center gap-16 md:gap-8${inView && !reduceMotion ? " lp-collage-live" : ""}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Text column */}
        <motion.div
          initial={false}
          animate={
            inView
              ? { opacity: 1, y: 0 }
              : { opacity: 0, y: reduceMotion ? 0 : 24 }
          }
          transition={inView ? { duration: 0.7, ease: "easeOut" } : { duration: 0.25, ease: "easeIn" }}
        >
          <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[60px] leading-[1.02] tracking-[-0.03em] text-[var(--fg)]">
            Faces real enough to{" "}
            <span className="text-[var(--accent)]">stop the scroll.</span>
          </h2>
          <p className="font-body text-lg text-[var(--fg-variant)] leading-[1.55] mt-[18px] max-w-[420px]">
            Hand-picked for every niche — 50+ AI actors and growing.
          </p>
          <div className="mt-9">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[16px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
            >
              Start free
              <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">auto_awesome</span>
            </Link>
          </div>
        </motion.div>

        {/* Actor collage */}
        <div className="lp-actor-collage relative h-[460px] md:h-[640px]">
          {/* Accent glow backdrop */}
          <div
            className="absolute left-1/2 top-1/2 w-[760px] h-[760px] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ background: "radial-gradient(circle at center, rgba(0,255,106,0.06) 0%, rgba(0,255,106,0.02) 40%, transparent 65%)" }}
          />
          <div className="lp-actor-collage-inner absolute inset-0">
            {CARDS.map((card, i) => (
              <div
                key={card.src}
                className="absolute"
                style={{
                  left: `calc(50% + ${card.x}px)`,
                  top: `calc(50% + ${card.y}px)`,
                  translate: "-50% -50%",
                  zIndex: card.z,
                }}
              >
                <motion.div style={parallax[card.z as 1 | 2 | 3]}>
                  <motion.div
                    initial={false}
                    animate={
                      inView
                        ? reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, scale: 1, rotate: card.rotate, y: 0 }
                        : reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.92, rotate: 0, y: 16 }
                    }
                    transition={
                      inView
                        ? reduceMotion
                          ? { duration: 0.4 }
                          : { type: "spring", stiffness: 120, damping: 16, delay: 0.15 + i * 0.09 }
                        : { duration: 0.22, ease: "easeIn" }
                    }
                    whileHover={
                      reduceMotion
                        ? undefined
                        : { rotate: card.rotate / 3, y: -8, zIndex: 10, transition: { duration: 0.25 } }
                    }
                  >
                    <div
                      className="lp-actor-card lp-actor-drift group relative overflow-hidden rounded-3xl"
                      style={{
                        width: card.size,
                        aspectRatio: "3 / 4",
                        border: "1px solid rgba(255,255,255,0.1)",
                        boxShadow: "0 24px 60px -20px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.06)",
                        ["--drift-dur" as string]: `${(5.4 + i * 0.7).toFixed(1)}s`,
                        ["--drift-delay" as string]: `${(-i * 1.1).toFixed(1)}s`,
                      }}
                    >
                      <Image
                        src={card.src}
                        alt={`AI actor ${card.name}`}
                        fill
                        sizes="(max-width: 768px) 40vw, 260px"
                        className="object-cover"
                      />
                      <span
                        className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full font-body text-[12px] font-semibold text-[var(--fg)] opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0"
                        style={{
                          background: "rgba(8,8,8,0.65)",
                          backdropFilter: "blur(8px)",
                          WebkitBackdropFilter: "blur(8px)",
                          border: "1px solid rgba(255,255,255,0.12)",
                        }}
                      >
                        {card.name} · {card.niche}
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            ))}

            {/* "+50 more" breadth card */}
            <div
              className="absolute"
              style={{ left: "calc(50% + 255px)", top: "calc(50% + -35px)", translate: "-50% -50%", zIndex: 1 }}
            >
              <motion.div
                initial={false}
                animate={
                  inView
                    ? reduceMotion
                      ? { opacity: 1 }
                      : { opacity: 1, scale: 1, rotate: 8, y: 0 }
                    : reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.92, rotate: 0, y: 16 }
                }
                transition={
                  inView
                    ? reduceMotion
                      ? { duration: 0.4 }
                      : { type: "spring", stiffness: 120, damping: 16, delay: 0.15 + CARDS.length * 0.09 }
                    : { duration: 0.22, ease: "easeIn" }
                }
                whileHover={reduceMotion ? undefined : { rotate: 3, y: -8, transition: { duration: 0.25 } }}
              >
                <Link
                  href="/signup"
                  className="flex flex-col items-center justify-center gap-1 rounded-3xl no-underline transition-colors duration-200"
                  style={{
                    width: 112,
                    aspectRatio: "3 / 4",
                    background: "var(--surface-low)",
                    border: "1px solid var(--border-strong)",
                  }}
                >
                  <span className="font-display font-bold text-[28px] text-[var(--fg)] leading-none">+50</span>
                  <span className="font-body text-[12px] text-[var(--muted)] font-medium">more actors</span>
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
