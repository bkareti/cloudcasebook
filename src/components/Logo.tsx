/**
 * Cloud Casebook mark: a large open casebook with a cloud rising from it, and an amber bookmark
 * for must-prepare items. The book is the dominant shape so the mark stays legible at small sizes.
 */
export function Logo({
  className = "w-9 h-9",
  title,
  tone = "light",
}: {
  className?: string;
  title?: string;
  /** "dark" lifts the tile slightly so it stands out on the navy sidebar. */
  tone?: "light" | "dark";
}) {
  const tile = tone === "dark" ? "#17396b" : "#0b1f3a";
  return (
    <svg viewBox="0 0 96 96" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect width="96" height="96" rx="24" fill={tile} />
      <path d="M30 45 H66 A10 10 0 0 0 66 25 A15 15 0 0 0 38 23 A12 12 0 0 0 30 45 Z" fill="#38bdf8" />
      <path d="M48 80 C38 73 25 72 13 75 V47 C25 44 38 45 48 52 Z" fill="#f8fafc" />
      <path d="M48 80 C58 73 71 72 83 75 V47 C71 44 58 45 48 52 Z" fill="#f8fafc" />
      <path d="M48 52 V80" stroke={tile} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M60 47.2 V62 L63 59 L66 62 V46.4 Z" fill="#f59e0b" />
    </svg>
  );
}

/** The two-weight wordmark. Use tone="dark" on navy backgrounds. */
export function Wordmark({ className = "text-lg", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={`font-display leading-none ${tone === "dark" ? "text-white" : "text-brand-900"} ${className}`}>
      <span className="font-medium">Cloud</span>{" "}
      <span className={`font-bold ${tone === "dark" ? "text-sky-300" : "text-brand-600"}`}>Casebook</span>
    </span>
  );
}
