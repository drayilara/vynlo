import Link from "next/link";
import { BsRocketFill } from "react-icons/bs";

const TAGS = [
  { text: "Video", icon: "videocam", angle: -155, dist: 200, sub: "0:18 · Vertical" },
  { text: "Image", icon: "image", angle: -25, dist: 200, sub: "9:16 · Product stills" },
  { text: "Actor", icon: "face", angle: 155, dist: 245, sub: "50+ faces" },
  { text: "Script", icon: "auto_awesome", angle: 25, dist: 245, sub: "AI auto-write" },
  { text: "AI Models", icon: "hub", angle: -90, dist: 280, sub: "Seedance · Kling · Veo" },
  { text: "Lip Sync", icon: "mic", angle: 90, dist: 280, sub: "Any voice" },
];

export default function FinalCtaSection() {
  return (
    <section className="lp-section-vpad relative pt-[160px] pb-0 border-t border-[var(--border)] overflow-hidden">
      {/* Heading + CTA */}
      <div className="lp-section-pad max-w-[1000px] mx-auto px-6 md:px-14 text-center relative z-[2]">
        <h2 className="lp-h1 font-display font-bold text-[48px] md:text-[88px] leading-[0.98] tracking-[-0.035em] text-[var(--fg)]">
          Supercharge your{" "}
          <span className="text-[var(--accent)]">UGC pipeline.</span>
        </h2>
        <div className="mt-9 flex justify-center">
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[18px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Get started
            <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
          </Link>
        </div>
      </div>

      {/* Launchpad visual */}
      <div className="lp-launchpad relative h-[700px] mt-0 flex items-center justify-center" style={{ isolation: "isolate" }}>
        {/* Radial backdrop */}
        <div
          className="absolute left-1/2 top-1/2 w-[1000px] h-[1000px] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
          style={{ background: "radial-gradient(circle at center, rgba(0,255,106,0.10) 0%, rgba(0,255,106,0.04) 22%, transparent 55%)" }}
        />

        {/* Pulse rings */}
        <div className="lp-pulse vynlo-pulse-ring" />
        <div className="lp-pulse vynlo-pulse-ring d1" />
        <div className="lp-pulse vynlo-pulse-ring d2" />

        {/* Concentric rings SVG */}
        <svg
          viewBox="-500 -500 1000 1000"
          className="lp-launchpad-svg absolute left-1/2 top-1/2 w-[700px] h-[700px] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1]"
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
            {[80, 160, 240, 320, 400].map((r, i) => (
              <circle
                key={i}
                cx="0"
                cy="0"
                r={r}
                fill="none"
                stroke="rgba(0,255,106,0.35)"
                strokeWidth="1"
                strokeDasharray={i % 2 === 0 ? "none" : "4 6"}
              />
            ))}
            <line x1="-460" y1="0" x2="460" y2="0" stroke="rgba(0,255,106,0.12)" strokeWidth="1" />
            <line x1="0" y1="-460" x2="0" y2="460" stroke="rgba(0,255,106,0.12)" strokeWidth="1" />
          </g>
        </svg>

        {/* Exhaust beam */}
        <div
          className="lp-exhaust vynlo-exhaust-anim absolute left-1/2 z-[1] pointer-events-none"
          style={{
            top: "calc(50% + 40px)",
            width: 120,
            height: 360,
            background: "linear-gradient(to bottom, rgba(0,255,106,0.5) 0%, rgba(0,255,106,0.18) 40%, transparent 100%)",
            filter: "blur(20px)",
          }}
        />

        {/* Rocket */}
        <div className="lp-rocket-disc vynlo-rocket-anim relative z-[3] flex items-center justify-center">
          <BsRocketFill
            className="text-[var(--accent)]"
            style={{ fontSize: 88 }}
          />
        </div>

        {/* Orbiting tag cards */}
        {TAGS.map((tag, i) => {
          const rad = (tag.angle * Math.PI) / 180;
          const x = Math.cos(rad) * tag.dist;
          const y = Math.sin(rad) * tag.dist;
          return (
            <div
              key={tag.text}
              className="lp-launchpad-tag orbit-card absolute z-[2] flex items-center gap-3 px-4 py-3 rounded-2xl min-w-[120px]"
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: "translate(-50%, -50%)",
                background: "rgba(17,17,17,0.7)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "0 12px 32px -12px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.04)",
                animationDelay: `${i * 0.4}s`,
              }}
            >
              <span
                className="flex-none w-8 h-8 rounded-[10px] flex items-center justify-center"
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
          );
        })}
      </div>
    </section>
  );
}
