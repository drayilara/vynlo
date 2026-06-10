import Link from "next/link";
import Launchpad from "./Launchpad";

export default function FinalCtaSection() {
  return (
    <section className="lp-section-vpad relative pt-[160px] pb-0 border-t border-[var(--border)] overflow-hidden">
      {/* Heading + CTA */}
      <div className="lp-section-pad max-w-[1000px] mx-auto px-6 md:px-14 text-center relative z-[2]">
        <h2 className="lp-h1 font-display font-bold text-[48px] md:text-[88px] leading-[0.98] tracking-[-0.035em] text-[var(--fg)]">
          Supercharge your{" "}
          <span className="text-[var(--accent)]">creative pipeline.</span>
        </h2>
        <div className="mt-9 flex justify-center">
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2.5 bg-[var(--accent)] text-[var(--on-accent)] px-7 py-[18px] rounded-xl font-body text-base font-bold shadow-[var(--glow-cta)] no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Start free
            <span className="material-symbols-outlined text-[18px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
          </Link>
        </div>
      </div>

      <Launchpad />
    </section>
  );
}
