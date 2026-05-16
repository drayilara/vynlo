import React from "react";
import Link from "next/link";

const COMP_HEADERS = [
  { name: "Vynlo", highlight: true },
  { name: "Arcads", highlight: false },
  { name: "HeyGen", highlight: false },
  { name: "Higgsfield", highlight: false },
];

type RowKind = "text" | "yn";
type YnValue = { yes: boolean; text: string };

const COMP_ROWS: { label: string; kind: RowKind; values: (string | YnValue)[] }[] = [
  { label: "Entry price", kind: "text", values: ["$45 / mo", "$110 / mo", "$29 / mo", "$15 / mo"] },
  {
    label: "Free trial", kind: "yn", values: [
      { yes: true, text: "$5 trial, no commitment" },
      { yes: false, text: "Pay before you generate a single video" },
      { yes: true, text: "3 videos/mo, watermarked" },
      { yes: true, text: "Daily credits, capped" },
    ],
  },
  {
    label: "Video + images in one tool", kind: "yn", values: [
      { yes: true, text: "Both, side-by-side" },
      { yes: true, text: "Both" },
      { yes: false, text: "Video only" },
      { yes: true, text: "Both" },
    ],
  },
  {
    label: "Built for ecomm ads", kind: "yn", values: [
      { yes: true, text: "Purpose-built for ecomm, TikTok sellers, agencies" },
      { yes: true, text: "Performance-marketing focused" },
      { yes: false, text: "Too polished — corporate feel" },
      { yes: false, text: "Creative tool, not performance" },
    ],
  },
  {
    label: "Credits never expire", kind: "yn", values: [
      { yes: true, text: "Never expire, never zero" },
      { yes: false, text: "Reset every billing cycle" },
      { yes: false, text: "Expire monthly" },
      { yes: false, text: "High burn, no rollover" },
    ],
  },
  {
    label: "Support", kind: "yn", values: [
      { yes: true, text: "Founder-led, direct access" },
      { yes: true, text: "Founder-led" },
      { yes: false, text: "Known bugs, slow resolution" },
      { yes: false, text: "48hr+ ticket response" },
    ],
  },
];

function CompCell({ kind, value, highlight }: { kind: RowKind; value: string | YnValue; highlight: boolean }) {
  const baseColor = highlight ? "var(--fg)" : "var(--fg-variant)";
  if (kind === "text") {
    return (
      <div className="font-display font-bold text-[22px] tracking-[-0.02em] leading-[1.1]" style={{ color: baseColor }}>
        {value as string}
      </div>
    );
  }
  const v = value as YnValue;
  return (
    <div className="flex flex-col gap-2">
      <span
        className="material-symbols-outlined text-[20px]"
        style={{
          color: v.yes ? "var(--accent)" : "#FF6B6B",
          fontVariationSettings: '"FILL" 1',
        }}
      >
        {v.yes ? "check_circle" : "cancel"}
      </span>
      <span className="font-body text-[13px] leading-[1.45]" style={{ color: v.yes ? baseColor : "var(--muted)", textWrap: "pretty" as never }}>
        {v.text}
      </span>
    </div>
  );
}

export default function ComparisonSection() {
  return (
    <section className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="lp-section-pad max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <span className="font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">Why Vynlo</span>
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] mt-3.5 text-[var(--fg)]">
          Stack us up.
        </h2>
        <p className="lp-sub mt-[18px] mx-auto font-body text-lg text-[var(--fg-variant)] max-w-[580px] leading-[1.55]">
          Here&apos;s the honest read on how we compare to other AI UGC tools.
        </p>
      </div>

      <div className="lp-comparison-wrap max-w-[1280px] mx-auto px-8 overflow-x-auto">
        <div className="relative min-w-[800px]">
          {/* Vynlo column highlight */}
          <div
            className="absolute top-0 bottom-0 comp-highlight-col rounded-3xl pointer-events-none"
            style={{
              left: "calc(100% * (1.2 / 5.2))",
              width: "calc(100% * (1 / 5.2))",
            }}
          />

          <div className="grid relative" style={{ gridTemplateColumns: "1.2fr 1fr 1fr 1fr 1fr" }}>
            {/* Header row */}
            <div style={{ padding: "28px 20px 18px" }} />
            {COMP_HEADERS.map((h) => (
              <div key={h.name} className="text-left" style={{ padding: "28px 20px 18px" }}>
                {h.highlight ? (
                  <div className="font-display font-bold text-2xl tracking-[-0.04em] text-[var(--fg)]">
                    V<span className="text-[var(--accent)]">y</span>nlo
                  </div>
                ) : (
                  <div className="font-display font-bold text-lg tracking-[-0.02em] text-[var(--muted-4)]">{h.name}</div>
                )}
              </div>
            ))}

            {/* Feature rows */}
            {COMP_ROWS.map((row, ri) => (
              <React.Fragment key={ri}>
                <div className="p-5 border-t border-[var(--border)] font-body text-[13px] font-semibold tracking-[0.04em] text-[var(--muted-4)] uppercase flex items-start">
                  {row.label}
                </div>
                {row.values.map((v, ci) => (
                  <div key={ci} className="p-5 border-t border-[var(--border)] flex items-start">
                    <CompCell kind={row.kind} value={v} highlight={COMP_HEADERS[ci].highlight} />
                  </div>
                ))}
              </React.Fragment>
            ))}

            {/* CTA row */}
            <div className="border-t border-[var(--border)]" style={{ padding: "26px 20px" }} />
            <div className="border-t border-[var(--border)]" style={{ padding: "26px 20px" }}>
              <Link
                href="/signup"
                className="group w-full bg-[var(--accent)] text-[var(--on-accent)] border-none px-4 py-3.5 rounded-xl font-body text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-[var(--glow-cta)] no-underline transition-transform duration-150 ease-out hover:scale-[1.03] active:scale-[0.97]"
              >
                Start with Vynlo
                <span className="material-symbols-outlined text-[16px] transition-transform duration-200 ease-out group-hover:translate-x-0.5">arrow_forward</span>
              </Link>
            </div>
            <div className="border-t border-[var(--border)]" style={{ padding: "26px 20px" }} />
            <div className="border-t border-[var(--border)]" style={{ padding: "26px 20px" }} />
            <div className="border-t border-[var(--border)]" style={{ padding: "26px 20px" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
