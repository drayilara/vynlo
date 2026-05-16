import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="lp-section-pad flex flex-col items-center text-center gap-7 px-6 pt-24 pb-20 md:px-14 md:pt-[140px] md:pb-[120px] max-w-[1100px] mx-auto">
      <h1 className="lp-h1 font-display font-bold text-[48px] md:text-[88px] leading-[0.98] tracking-[-0.035em] max-w-[1000px]">
        Idea to live UGC video in{" "}
        <span className="text-[var(--accent)] underline decoration-4 underline-offset-[10px]">
          under 5 minutes.
        </span>
      </h1>
      <p className="lp-sub font-body text-xl leading-[1.55] text-[var(--fg-variant)] max-w-[720px]">
        Vynlo is an AI UGC studio for ecomm brands, TikTok sellers, and agencies.
        Choose from 50+ AI actors, generate videos and images, and launch content
        that converts — no camera, no creators, no waiting.
      </p>
      <div className="lp-cta-row flex flex-col sm:flex-row gap-3.5 items-center mt-2">
        <Link
          href="/signup"
          className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[18px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
        >
          Get started
          <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
        </Link>
        <button className="inline-flex items-center gap-2.5 bg-transparent text-[var(--fg)] border border-[var(--border-strong)] px-[22px] py-[17px] rounded-xl font-body text-[15px] font-medium">
          <span className="material-symbols-outlined text-[18px] text-[var(--fg-variant)]">play_circle</span>
          Watch a 60s demo
        </button>
      </div>
    </section>
  );
}
