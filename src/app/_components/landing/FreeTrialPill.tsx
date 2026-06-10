export default function FreeTrialPill() {
  return (
    <div
      className="inline-flex items-center gap-2.5 rounded-full px-5 py-3"
      style={{
        background: "rgba(0,255,106,0.07)",
        border: "1px solid rgba(0,255,106,0.22)",
        boxShadow: "0 0 32px -8px rgba(0,255,106,0.25), inset 0 1px 0 rgba(255,255,255,0.04)",
      }}
    >
      <span
        className="flex-none w-2 h-2 rounded-full bg-[var(--accent)]"
        style={{
          boxShadow: "0 0 8px rgba(0,255,106,0.8)",
          animation: "vynlo-pulse 2s ease-in-out infinite",
        }}
      />
      <span className="font-body text-[13px] md:text-sm font-semibold text-[var(--fg)] leading-snug">
        Try Vynlo free — <span className="text-[var(--accent)]">20 credits on signup</span>
        <span className="text-[var(--muted-4)]"> · </span>No credit card required
      </span>
    </div>
  );
}
