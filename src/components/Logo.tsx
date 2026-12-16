import Link from "next/link";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path
        d="M21.5 9.5c-1.4-1.3-3.4-2-5.6-2-3.3 0-5.6 1.8-5.6 4.4 0 5.6 11.6 3.4 11.6 8.6 0 2.5-2.4 4.2-5.9 4.2-2.6 0-4.8-.9-6.3-2.4"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M4 14h3.5M3 18h3" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="StrideGuide home">
      <LogoMark className={size === "lg" ? "h-10 w-10" : "h-8 w-8"} />
      <span className={`font-display font-extrabold tracking-tight ${size === "lg" ? "text-2xl" : "text-xl"}`}>
        Stride<span className="text-accent">Guide</span>
      </span>
    </Link>
  );
}
