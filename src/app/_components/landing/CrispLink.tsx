"use client";

export function CrispLink() {
  return (
    <button
      type="button"
      onClick={() => window.$crisp?.push(["do", "chat:open"])}
      className="font-body text-sm text-[var(--fg-variant)] hover:text-[var(--fg)] transition-colors bg-transparent border-none p-0 cursor-pointer text-left"
    >
      Contact support
    </button>
  );
}
