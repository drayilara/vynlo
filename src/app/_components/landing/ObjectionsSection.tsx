/* eslint-disable @next/next/no-img-element */

const VARIANTS = [
  { thumb: "/actors/ivy.webp", title: "Hook · POV unboxing", actor: "Ivy", roas: "5.4×", ctr: "3.2%", status: "SCALE", tone: "win" as const },
  { thumb: "/actors/dayo.webp", title: "Hook · 30-day results", actor: "Dayo", roas: "4.1×", ctr: "2.7%", status: "SCALE", tone: "win" as const },
  { thumb: "/actors/nia.webp", title: "Hook · Comparison vs X", actor: "Nia", roas: "2.8×", ctr: "1.9%", status: "TEST", tone: "neutral" as const },
  { thumb: "/actors/marcus.webp", title: "Hook · Did I get scammed?", actor: "Marcus", roas: "0.6×", ctr: "0.7%", status: "KILL", tone: "down" as const },
];

function ObjectionDashboard() {
  return (
    <div className="lp-obj-dashboard bg-[var(--surface)] border border-[var(--border-default)] rounded-3xl p-6 flex flex-col gap-[18px] relative overflow-hidden shadow-[var(--shadow-2xl)]">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-body text-[11px] font-bold tracking-[0.1em] text-[var(--muted-4)] uppercase">Creative performance · 30d</div>
          <div className="font-display font-bold text-lg text-[var(--fg)] tracking-[-0.02em] mt-1">Glow Serum · Meta + TikTok</div>
        </div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-[5px] bg-[rgba(0,255,106,0.1)] border border-[rgba(0,255,106,0.22)] rounded-full font-body text-[10px] font-bold tracking-[0.06em] text-[var(--accent)]">
          <span className="w-[5px] h-[5px] rounded-full bg-[var(--accent)]" />
          LIVE
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { label: "Blended ROAS", value: "4.2×", delta: "+1.6×" },
          { label: "Hook-rate", value: "62%", delta: "+18pp" },
          { label: "CPM", value: "$8.40", delta: "−34%" },
        ].map((m, i) => (
          <div key={i} className="p-3 bg-[var(--surface-low)] border border-[var(--border-default)] rounded-xl">
            <div className="font-body text-[10px] text-[var(--muted)] tracking-[0.08em] uppercase">{m.label}</div>
            <div className="flex items-baseline gap-1.5 mt-1.5">
              <span className="font-display font-bold text-[22px] tracking-[-0.02em] text-[var(--fg)]">{m.value}</span>
              <span className="font-body text-[11px] font-bold text-[var(--accent)]">{m.delta}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Variants table */}
      <div className="bg-[var(--surface-low)] border border-[var(--border-default)] rounded-[14px] p-1.5">
        <div className="grid gap-2 px-3 py-2 font-body text-[10px] font-bold tracking-[0.08em] uppercase text-[var(--muted)] border-b border-[var(--border-default)]" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 60px 80px" }}>
          <span>Variant</span>
          <span className="text-right">ROAS</span>
          <span className="text-right">CTR</span>
          <span className="text-right">Status</span>
        </div>
        {VARIANTS.map((v, i) => {
          const sColor = v.tone === "win" ? "var(--accent)" : v.tone === "down" ? "#FF6B6B" : "var(--fg-variant)";
          const sBg = v.tone === "win" ? "rgba(0,255,106,0.1)" : v.tone === "down" ? "rgba(255,68,68,0.08)" : "var(--surface-high)";
          const sBorder = v.tone === "win" ? "rgba(0,255,106,0.2)" : v.tone === "down" ? "rgba(255,68,68,0.18)" : "var(--border-default)";
          return (
            <div key={i} className="grid gap-2 px-3 py-2.5 items-center" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 60px 80px", borderBottom: i === VARIANTS.length - 1 ? "none" : "1px solid var(--border)" }}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[6px] overflow-hidden flex-none" style={{ filter: v.tone === "down" ? "saturate(0.4) brightness(0.6)" : "none" }}>
                  <img src={v.thumb} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="font-body text-xs font-semibold truncate" style={{ color: v.tone === "down" ? "var(--muted)" : "var(--fg)", textDecoration: v.tone === "down" ? "line-through" : "none" }}>{v.title}</div>
                  <div className="font-body text-[10px] text-[var(--muted)]">Actor · {v.actor}</div>
                </div>
              </div>
              <div className="font-display font-bold text-[13px] text-right tracking-[-0.01em]" style={{ color: v.tone === "down" ? "var(--muted)" : "var(--fg)" }}>{v.roas}</div>
              <div className="font-body text-xs text-right" style={{ color: v.tone === "down" ? "var(--muted)" : "var(--fg-variant)" }}>{v.ctr}</div>
              <div className="text-right">
                <span className="inline-block px-2 py-[3px] rounded-full font-body text-[9px] font-bold tracking-[0.08em]" style={{ color: sColor, background: sBg, border: `1px solid ${sBorder}` }}>{v.status}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ObjectionsSection() {
  return (
    <section className="lp-section-vpad pt-[120px] pb-[140px] border-t border-[var(--border)]">
      <div className="max-w-[1100px] mx-auto px-6 md:px-14 pb-16 text-center">
        <h2 className="lp-h2 font-display font-bold text-[40px] md:text-[64px] leading-none tracking-[-0.03em] text-[var(--fg)]">
          Yeah, we know what you&apos;re thinking.
        </h2>
      </div>
      <div className="lp-obj lp-section-pad max-w-[1280px] mx-auto px-6 md:px-14 grid grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-8 md:gap-14 items-center">
        {/* Text column */}
        <div className="lp-obj-text flex flex-col gap-7">
          <div className="flex flex-col gap-1">
            <span className="lp-obj-glyph font-display font-bold text-[120px] leading-[0.7] text-[var(--surface-high)] select-none block" aria-hidden="true">&ldquo;</span>
            <p className="lp-obj-quote m-0 font-display italic font-medium text-[24px] md:text-[30px] leading-[1.3] tracking-[-0.02em] text-[var(--muted-4)]">
              Will it actually convert? Or just look fake?
            </p>
          </div>
          <div className="flex items-center gap-3 font-body text-xs font-bold tracking-[0.14em] text-[var(--accent)] uppercase">
            <span className="inline-block w-8 h-px bg-[var(--accent)]" />
            Our answer
          </div>
          <h3 className="lp-h3 m-0 font-display font-bold text-[36px] md:text-[48px] leading-[1.05] tracking-[-0.03em] text-[var(--fg)]">
            Built to convert,<br />not just engage.
          </h3>
          <p className="m-0 font-body text-[17px] leading-[1.6] text-[var(--fg-variant)] max-w-[520px]">
            The actors, formats, and scripts are optimised for TikTok and Instagram feed behaviour. Test fast, kill what doesn&apos;t work, scale what does.
          </p>
        </div>
        {/* Visual column */}
        <ObjectionDashboard />
      </div>
    </section>
  );
}
