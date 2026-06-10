import Link from "next/link";
import { CrispLink } from "./CrispLink";

const MENU_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Who it's for", href: "#who-its-for" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "Blog", href: "#blog" },
];

const LEGAL_LINKS = [
  { label: "Privacy policy", href: "#privacy" },
  { label: "Terms of service", href: "#terms" },
  { label: "Acceptable use", href: "#aup" },
];

function FooterColumn({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-body text-[11px] font-bold tracking-[0.14em] text-[var(--muted-4)] uppercase mb-[18px]">
        {heading}
      </div>
      <ul className="flex flex-col gap-3 list-none m-0 p-0">
        {children}
      </ul>
    </div>
  );
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a
        href={href}
        className="font-body text-sm text-[var(--fg-variant)] hover:text-[var(--fg)] transition-colors no-underline"
      >
        {label}
      </a>
    </li>
  );
}

export default function Footer() {
  return (
    <footer className="bg-[var(--bg)] mt-20">
      <div className="lp-cols-footer lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 pt-20 pb-16 grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr] gap-12 md:gap-20 items-start">
        {/* Brand block */}
        <div className="flex flex-col gap-6">
          <Link
            href="/"
            className="font-display font-bold text-5xl tracking-[-0.05em] text-[var(--fg)] leading-none no-underline"
          >
            V<span className="text-[var(--accent)]">y</span>nlo
          </Link>
          <p className="font-body text-[15px] leading-[1.55] text-[var(--fg-variant)] max-w-[360px] m-0">
            The AI creative studio for ecomm brands, TikTok sellers, and agencies.
          </p>
          <div className="font-body text-[13px] text-[var(--muted)] tracking-[0.02em] mt-2">
            &copy; 2026 Vynlo. All rights reserved.
          </div>
        </div>
        <FooterColumn heading="Menu">
          {MENU_LINKS.map((l) => <FooterLink key={l.label} href={l.href} label={l.label} />)}
          <li><CrispLink /></li>
        </FooterColumn>
        <FooterColumn heading="Legal">
          {LEGAL_LINKS.map((l) => <FooterLink key={l.label} href={l.href} label={l.label} />)}
        </FooterColumn>
      </div>

      {/* Giant wordmark */}
      <div className="overflow-hidden px-0 pt-10 pb-20">
        <div className="lp-wordmark font-display font-bold text-[clamp(120px,22vw,320px)] leading-[0.85] tracking-[-0.06em] text-center select-none footer-wordmark pb-6">
          V<span className="footer-wordmark-y">y</span>nlo
        </div>
      </div>
    </footer>
  );
}
