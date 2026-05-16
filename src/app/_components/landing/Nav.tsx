"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const NAV_LINKS = [
  { label: "How it works", id: "how-it-works" },
  { label: "Who it's for", id: "who-its-for" },
  { label: "Pricing", id: "pricing" },
  { label: "FAQ", id: "faq" },
];

export default function Nav() {
  const [active, setActive] = useState("");

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[rgba(10,10,10,0.72)] backdrop-blur-[24px] border-b border-[var(--border)]">
      <div className="lp-nav max-w-[1280px] mx-auto grid grid-cols-[1fr_auto_1fr] items-center px-6 py-5 md:px-14">
        {/* Logo */}
        <div className="flex items-center gap-3.5 justify-self-start">
          <Link
            href="/"
            className="font-display font-bold text-[22px] tracking-[-0.05em] text-[var(--fg)] leading-none"
          >
            V<span className="text-[var(--accent)]">y</span>nlo
          </Link>
        </div>

        {/* Center nav links */}
        <div className="lp-nav-mid hidden md:flex items-center gap-9 justify-self-center">
          {NAV_LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`font-body text-sm no-underline transition-all duration-200 px-3.5 py-1.5 rounded-lg ${
                active === l.id
                  ? "text-[var(--fg)] font-semibold bg-[var(--surface-high)]"
                  : "text-[var(--muted)] font-normal bg-transparent"
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-5 justify-self-end">
          <Link
            href="/signin"
            className="lp-nav-signin font-body text-[13px] text-[var(--fg)] font-medium hidden md:inline-flex items-center px-[14px] py-2 rounded-[10px] hover:bg-[var(--surface-high)] transition-all duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="lp-nav-cta group inline-flex items-center gap-1.5 bg-[var(--accent)] text-[var(--on-accent)] px-[18px] py-2.5 rounded-[10px] font-body text-[13px] font-bold transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
          >
            Get started
            <span className="material-symbols-outlined text-[16px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
