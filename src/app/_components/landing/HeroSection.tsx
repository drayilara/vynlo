import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="lp-section-pad flex flex-col items-center text-center gap-7 px-6 pt-24 pb-20 md:px-14 md:pt-[140px] md:pb-[120px] max-w-[1100px] mx-auto">
      <h1 className="lp-h1 font-display font-bold text-[24px] md:text-[59px] leading-[1.3] md:leading-[0.98] tracking-[-0.035em] max-w-[1000px]">
        <span className="line-through decoration-[var(--muted)] decoration-[1.5px]">
          1 creator, 2 weeks, 2 ads
        </span>{" "}
        or{" "}
        <span className="text-[var(--accent)] no-underline md:underline decoration-4 md:underline-offset-[10px]">
          10 ads right now?
        </span>
      </h1>
      <p className="lp-sub font-body text-xl leading-[1.55] text-[var(--fg-variant)] max-w-[720px]">
        Vynlo is an AI creative studio for ecom brands — generate images, videos,
        and ad formats at scale, without agencies or creators.
      </p>
      <div className="lp-cta-row flex flex-col sm:flex-row gap-3.5 items-center mt-2">
        <Link
          href="/signup"
          className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[18px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
        >
          Get started
          <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
        </Link>
{/* Watch demo button — hidden until video is ready */}
      </div>
    </section>
  );
}
