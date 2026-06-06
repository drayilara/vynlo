"use client";
/* eslint-disable @next/next/no-img-element */

import { memo, useState, useRef, useCallback, useEffect, useMemo, PointerEvent as RPointerEvent } from "react";
import { LandingVideo } from "./LandingVideo";
import { SHOWCASE_VIDEOS, videoUrl, posterUrl } from "./video-config";

const PROOF_CARDS = [
  { video: videoUrl("podcast-perfume-ad"), poster: posterUrl("podcast-perfume-ad") },
  { video: videoUrl("omni-landing"), poster: posterUrl("omni-landing") },
  { video: videoUrl("ialoset"), poster: posterUrl("ialoset") },
  { video: videoUrl("supplement"), poster: posterUrl("supplement") },
  { video: videoUrl("vynlo-roller"), poster: posterUrl("vynlo-roller") },
];

/* Card dimensions — every card occupies the SAME slot width in the track
   so that selecting a new card never changes the total track width.
   Featured cards render at scale(1), non-featured at scale(0.78). */
const CARD_W = 280;
const CARD_H = 500;
const GAP = 22;
const INACTIVE_SCALE = 0.78;

// Module-level flag: has the user opted into audio in the proof carousel?
let proofAudioActive = false;

const ProofCard = memo(function ProofCard({ video, poster, featured, nearFeatured, onClick }: { video: string; poster: string; featured: boolean; nearFeatured: boolean; onClick: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  // Listen for other videos unmuting — mute ourselves
  useEffect(() => {
    if (!nearFeatured) return;
    const handler = (e: Event) => {
      if ((e as CustomEvent).detail !== video && videoRef.current) {
        videoRef.current.muted = true;
        setMuted(true);
      }
    };
    document.addEventListener("vynlo-video-unmute", handler);
    return () => document.removeEventListener("vynlo-video-unmute", handler);
  }, [video, nearFeatured]);

  // Enforce mute on non-featured cards (kills ghost/clone audio).
  // When becoming featured with audio mode on, unmute this one.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (featured) {
      v.currentTime = 0;
      if (proofAudioActive) {
        v.muted = false;
        setMuted(false);
        document.dispatchEvent(new CustomEvent("vynlo-video-unmute", { detail: video }));
      }
      v.play().catch(() => {});
    } else {
      v.muted = true;
      setMuted(true);
    }
  }, [featured, video]);

  const toggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    const willUnmute = v.muted;
    v.muted = !v.muted;
    setMuted(v.muted);
    proofAudioActive = willUnmute;
    if (willUnmute) {
      document.dispatchEvent(new CustomEvent("vynlo-video-unmute", { detail: video }));
    }
  }, [video]);

  return (
    <div
      onClick={onClick}
      className="flex-none cursor-pointer"
      style={{
        width: CARD_W,
        height: CARD_H,
        willChange: "transform",
        transition: "transform 500ms cubic-bezier(0.22, 0.61, 0.36, 1)",
        transform: featured ? "scale(1)" : `scale(${INACTIVE_SCALE})`,
      }}
    >
      <div
        className={`w-full h-full rounded-[28px] overflow-hidden relative ${featured ? "lp-proof-card-feat" : "lp-proof-card"}`}
        style={{
          border: featured ? "1px solid var(--border-emphasis)" : "1px solid var(--border-default)",
          background: "var(--surface-low)",
          boxShadow: featured
            ? "0 40px 80px -30px rgba(0,0,0,0.7), 0 0 0 6px rgba(255,255,255,0.02)"
            : "0 20px 40px -20px rgba(0,0,0,0.6)",
        }}
      >
        {nearFeatured ? (
          <video
            ref={videoRef}
            src={video}
            poster={poster}
            muted
            autoPlay
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="w-full h-full object-cover" />
        )}
        {featured ? (
          <button
            onClick={toggleMute}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/60 backdrop-blur-[8px] flex items-center justify-center border border-white/10 cursor-pointer transition-opacity"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            <span className="material-symbols-outlined text-[16px] text-white">
              {muted ? "volume_off" : "volume_up"}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
});

function StatCardShell({ headline, sublabel, children }: { headline: string; sublabel: string; children: React.ReactNode }) {
  return (
    <div className="lp-stat-card bg-[var(--surface)] border border-[var(--border-default)] rounded-3xl p-6 min-h-[280px] flex flex-col gap-4 relative overflow-hidden">
      <div>
        <div className="font-display font-bold text-[22px] tracking-[-0.02em] text-[var(--fg)] leading-[1.1]">
          {headline}
        </div>
        <div className="mt-1.5 font-body text-sm text-[var(--muted)] leading-[1.5]">{sublabel}</div>
      </div>
      <div className="flex-1 relative">{children}</div>
    </div>
  );
}

function StatCardDollars() {
  const avatars = [
    { src: "/actors/amara.webp", size: 64, top: 30, left: 18 },
    { src: "/actors/dayo.webp", size: 92, top: 18, left: 110 },
    { src: "/actors/claire.webp", size: 56, top: 110, left: 80 },
    { src: "/actors/nadia.webp", size: 76, top: 90, left: 180 },
    { src: "/actors/ava.webp", size: 48, top: 50, left: 220 },
  ];
  return (
    <div className="absolute inset-0">
      <div className="absolute -right-[18px] -bottom-9 font-display font-bold text-[260px] leading-none text-[var(--surface-high)] tracking-[-0.06em] pointer-events-none select-none">
        $
      </div>
      {avatars.map((a, i) => (
        <div
          key={i}
          className="absolute rounded-full overflow-hidden border-2 border-[var(--surface-highest)] bg-[var(--surface-low)]"
          style={{ top: a.top, left: a.left, width: a.size, height: a.size, boxShadow: "0 10px 24px -8px rgba(0,0,0,0.7)" }}
        >
          <img src={a.src} alt="" className="w-full h-full object-cover" />
        </div>
      ))}
    </div>
  );
}

function BrandPill({ label }: { label: string }) {
  return (
    <div
      className="h-9 rounded-full bg-[var(--surface-low)] border border-[var(--border-default)] flex items-center justify-center px-4 font-display font-bold text-[13px] tracking-[-0.01em] text-[var(--fg-variant)] whitespace-nowrap flex-shrink-0"
      style={{ boxShadow: "0 4px 12px -6px rgba(0,0,0,0.4)" }}
    >
      {label}
    </div>
  );
}

const BRAND_ROW_1 = ["Vorra", "SANO", "Driftwell", "KYVA", "N\u016ARA", "Omari"];
const BRAND_ROW_2 = ["Petalux", "RVLVE", "Sol\u00E8ne", "GRDN", "Clayo", "Vireo"];
const BRAND_ROW_3 = ["Amaris", "TARO", "Vellum", "Onyx & Co.", "Lumos", "Helio"];

function BrandMarqueeRow({ brands, direction }: { brands: string[]; direction: "left" | "right" }) {
  const doubled = [...brands, ...brands];
  return (
    <div className="flex overflow-hidden">
      <div className={`flex gap-2.5 ${direction === "left" ? "brands-marquee-left" : "brands-marquee-right"}`}>
        {doubled.map((b, i) => <BrandPill key={i} label={b} />)}
      </div>
    </div>
  );
}

function StatCardBrands() {
  return (
    <div className="absolute inset-0 flex flex-col gap-2.5 justify-center overflow-hidden">
      <BrandMarqueeRow brands={BRAND_ROW_1} direction="left" />
      <BrandMarqueeRow brands={BRAND_ROW_2} direction="right" />
      <BrandMarqueeRow brands={BRAND_ROW_3} direction="left" />
    </div>
  );
}

function StatCardViews() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div
        className="font-display font-bold text-[148px] leading-none tracking-[-0.06em]"
        style={{
          background: "linear-gradient(180deg, var(--fg) 0%, var(--surface-highest) 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        1B+
      </div>
    </div>
  );
}

function StatCardActors() {
  const tiles = [
    "/actors/ava.webp", "/actors/amara.webp", "/actors/claire.webp", "/actors/dayo.webp",
    "/actors/jace.webp", "/actors/marcus.webp", "/actors/quinn.webp", "/actors/sage.webp",
  ];
  return (
    <div className="absolute inset-0 grid grid-cols-4 grid-rows-2 gap-2">
      {tiles.map((src, i) => (
        <div key={i} className="rounded-[10px] overflow-hidden border border-[var(--border-default)] relative">
          <img src={src} alt="" className="w-full h-full object-cover" />
        </div>
      ))}
      <div className="absolute right-1.5 bottom-1.5 px-2.5 py-[5px] rounded-full bg-[rgba(8,8,8,0.85)] border border-white/8 backdrop-blur-[8px] font-body text-[11px] font-bold tracking-[0.03em] text-[var(--fg)]">
        +42 MORE
      </div>
    </div>
  );
}

export default function ProofSection() {
  const n = PROOF_CARDS.length; // 5
  const PAD = 3;
  const totalSlots = n + PAD * 2;
  const defaultVIdx = PAD + 2;

  const [vIdx, setVIdx] = useState(defaultVIdx);
  const [mobileActive, setMobileActive] = useState(2); // separate state for mobile
  const [isMobile, setIsMobile] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const isTransitioning = useRef(false);

  // Detect mobile (matches the CSS breakpoint)
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Build extended card array (used on desktop/tablet) — memoized
  const extCards = useMemo(() => {
    const cards: { card: typeof PROOF_CARDS[0]; realIdx: number }[] = [];
    for (let i = 0; i < totalSlots; i++) {
      const realIdx = ((i - PAD) % n + n) % n;
      cards.push({ card: PROOF_CARDS[realIdx], realIdx });
    }
    return cards;
  }, [n, totalSlots]);

  const slotW = CARD_W + GAP;
  const centerSlot = defaultVIdx;
  const shiftX = (centerSlot - vIdx) * slotW;

  // The real index for dot indicators
  const activeRealIdx = isMobile ? mobileActive : ((vIdx - PAD) % n + n) % n;

  // Desktop click — virtual index carousel (functional setState avoids vIdx dep)
  const handleClick = useCallback((clickedVIdx: number) => {
    if (isMobile) return;
    if (isTransitioning.current) return;
    setVIdx(prev => {
      if (clickedVIdx === prev) return prev;
      isTransitioning.current = true;
      return clickedVIdx;
    });
  }, [isMobile]);

  // Mobile click — set active + scroll to center
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const handleMobileClick = useCallback((realIdx: number) => {
    setMobileActive(realIdx);
    const container = mobileScrollRef.current;
    if (!container) return;
    const card = container.children[realIdx] as HTMLElement;
    if (!card) return;
    const scrollLeft = card.offsetLeft - container.offsetWidth / 2 + card.offsetWidth / 2;
    container.scrollTo({ left: scrollLeft, behavior: "smooth" });
  }, []);

  // Scroll to the default featured card on mobile mount
  useEffect(() => {
    if (!isMobile) return;
    const container = mobileScrollRef.current;
    if (!container) return;
    const card = container.children[mobileActive] as HTMLElement;
    if (!card) return;
    const scrollLeft = card.offsetLeft - container.offsetWidth / 2 + card.offsetWidth / 2;
    container.scrollTo({ left: scrollLeft });
  }, [isMobile]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dot click (functional setState removes vIdx dep)
  const handleDotClick = useCallback((realIdx: number) => {
    if (isMobile) {
      handleMobileClick(realIdx);
      return;
    }
    if (isTransitioning.current) return;
    setVIdx(prev => {
      const canonical = PAD + realIdx;
      const diff = canonical - prev;
      if (diff === 0) return prev;
      isTransitioning.current = true;
      return prev + diff;
    });
  }, [isMobile, handleMobileClick]);

  // Desktop swipe
  const dragStart = useRef<{ x: number; t: number } | null>(null);
  const handlePointerDown = useCallback((e: RPointerEvent<HTMLDivElement>) => {
    if (isMobile) return; // native scroll handles mobile
    dragStart.current = { x: e.clientX, t: Date.now() };
  }, [isMobile]);
  const handlePointerUp = useCallback((e: RPointerEvent<HTMLDivElement>) => {
    if (isMobile || !dragStart.current || isTransitioning.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dt = Date.now() - dragStart.current.t;
    dragStart.current = null;
    const isSwipe = Math.abs(dx) > 50 || (Math.abs(dx) > 30 && dt < 300);
    if (isSwipe) {
      isTransitioning.current = true;
      setVIdx(prev => prev + (dx < 0 ? 1 : -1));
    }
  }, [isMobile]);

  // Desktop: teleport after transition
  const handleTransitionEnd = useCallback(() => {
    isTransitioning.current = false;
    setVIdx(prev => {
      const realIdx = ((prev - PAD) % n + n) % n;
      const canonical = PAD + realIdx;
      if (prev !== canonical) {
        const track = trackRef.current;
        if (track) {
          track.style.transition = "none";
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (track) track.style.transition = "transform 500ms cubic-bezier(0.22, 0.61, 0.36, 1)";
            });
          });
        }
        return canonical;
      }
      return prev;
    });
  }, [n]);

  return (
    <section className="pt-10 pb-[140px] relative">
      {/* Heading */}
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] text-[var(--fg)]">
          See it for yourself.
        </h2>
        <p className="mt-[18px] mx-auto font-body text-lg text-[var(--fg-variant)] max-w-[560px] leading-[1.55]">
          Here&apos;s why brands choose Vynlo.
        </p>
      </div>

      {/* Card carousel */}
      {isMobile ? (
        /* MOBILE: native horizontal scroll, click to feature */
        <div
          className="overflow-x-auto py-5"
          style={{ scrollSnapType: "x mandatory", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" }}
        >
          <div ref={mobileScrollRef} className="proof-scroll flex items-center gap-3 px-5" style={{ scrollSnapType: "x mandatory", overflowX: "auto", scrollbarWidth: "none" as never }}>
            {[...PROOF_CARDS].reverse().map((c, i) => (
              <ProofCard
                key={i}
                {...c}
                featured={i === mobileActive}
                nearFeatured={Math.abs(i - mobileActive) <= 1}
                onClick={() => handleMobileClick(i)}
              />
            ))}
          </div>
        </div>
      ) : (
        /* DESKTOP/TABLET: transform-based carousel with ghost cards */
        <div
          className="relative overflow-hidden touch-pan-y"
          style={{ height: CARD_H + 40, padding: "20px 0" }}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              ref={trackRef}
              className="lp-proof-row flex items-center"
              style={{
                gap: GAP,
                willChange: "transform",
                transition: "transform 500ms cubic-bezier(0.22, 0.61, 0.36, 1)",
                transform: `translateX(${shiftX}px)`,
              }}
              onTransitionEnd={handleTransitionEnd}
            >
              {extCards.map((entry, i) => (
                <ProofCard
                  key={i}
                  {...entry.card}
                  featured={i === vIdx}
                  nearFeatured={Math.abs(i - vIdx) <= 1}
                  onClick={() => handleClick(i)}
                />
              ))}
            </div>
          </div>
          <div className="absolute top-0 bottom-0 left-0 w-[220px] proof-fade-left pointer-events-none z-10" />
          <div className="absolute top-0 bottom-0 right-0 w-[220px] proof-fade-right pointer-events-none z-10" />
        </div>
      )}

      {/* Dot indicators */}
      <div className="flex items-center justify-center gap-2 mt-6">
        {PROOF_CARDS.map((_, i) => (
          <button
            key={i}
            onClick={() => handleDotClick(i)}
            aria-label={`View card ${i + 1}`}
            className="border-none p-0 cursor-pointer rounded-full transition-all"
            style={{
              width: i === activeRealIdx ? 28 : 8,
              height: 8,
              borderRadius: 999,
              background: i === activeRealIdx ? "var(--accent)" : "var(--border-strong)",
              transition: "all 400ms cubic-bezier(0.22, 0.61, 0.36, 1)",
            }}
          />
        ))}
      </div>

      {/* Capability spotlights — Hold / Wear / Talk (Row 2 — short clips) */}
      <div style={{ paddingTop: 120 }}>
        <div
          className="lp-section-pad lp-capabilities-grid"
          style={{
            maxWidth: 880,
            margin: "0 auto",
            padding: "0 56px",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 28,
            alignItems: "start",
          }}
        >
          {SHOWCASE_VIDEOS.row2.map((c) => (
            <div
              key={c.verb}
              style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "center" }}
            >
              <LandingVideo
                src={videoUrl(c.slug)}
                poster={posterUrl(c.slug)}
                alt={`AI actor demo: ${c.verb} your product`}
                lazy
                style={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "9 / 16",
                  borderRadius: 18,
                  overflow: "hidden",
                  border: "1px solid var(--border-default)",
                  background: "var(--surface-low)",
                  boxShadow: "0 24px 50px -28px rgba(0,0,0,0.7)",
                }}
              />
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 11,
                  lineHeight: 1.2,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase" as const,
                  color: "var(--muted)",
                  textAlign: "center" as const,
                }}
              >
                {c.verb} your product
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats heading */}
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pt-[120px] pb-8 text-center">
        <h3 className="lp-h3 font-display font-bold text-[36px] md:text-[48px] leading-[1.05] tracking-[-0.025em] text-[var(--fg)]">
          Built for results.
        </h3>
      </div>

      {/* Stats grid */}
      <div className="lp-cols-4 lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 grid grid-cols-2 md:grid-cols-4 gap-[18px]">
        <StatCardShell headline="$1M+ generated" sublabel="In ad revenue">
          <StatCardDollars />
        </StatCardShell>
        <StatCardShell headline="500+ brands" sublabel="Shipping daily on Vynlo">
          <StatCardBrands />
        </StatCardShell>
        <StatCardShell headline="1B+ views" sublabel="Delivered across all channels">
          <StatCardViews />
        </StatCardShell>
        <StatCardShell headline="50+ actors" sublabel="Across every vertical & language">
          <StatCardActors />
        </StatCardShell>
      </div>
    </section>
  );
}
