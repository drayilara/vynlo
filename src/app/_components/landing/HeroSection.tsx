import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="lp-hero lp-section-pad relative overflow-hidden flex flex-col items-center text-center gap-7 px-6 pt-24 pb-20 md:px-14 md:pt-[140px] md:pb-[120px] max-w-[1100px] mx-auto">
      {/* Headline — payoff */}
      <h1
        className="lp-hero-h1 animate-fade-in-up font-display font-bold text-[var(--fg)] max-w-[900px]"
        style={{ "--delay": "0ms" } as React.CSSProperties}
      >
        <span className="block">Create winning ads with AI.</span>
        <span className="accent block">Right now.</span>
      </h1>

      {/* Subhead */}
      <p
        className="lp-sub animate-fade-in-up font-body text-[clamp(18px,1.35vw,21px)] font-normal leading-[1.6] text-[var(--fg-variant)] max-w-[36rem]"
        style={{ "--delay": "90ms" } as React.CSSProperties}
      >
        Vynlo is an AI creative studio for ecom operators. Generate images, videos,
        and ad formats at scale{" "}
        <span className="font-medium text-[var(--fg)]">— without agencies or creators.</span>
      </p>

      {/* CTA */}
      <div
        className="lp-cta-row animate-fade-in-up flex flex-col sm:flex-row gap-3.5 items-center mt-2"
        style={{ "--delay": "180ms" } as React.CSSProperties}
      >
        <Link
          href="/signup"
          className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[18px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
        >
          Get started
          <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
        </Link>
      </div>
    </section>
  );
}
