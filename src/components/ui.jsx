import { CheckCircle2, Clock, Sparkles, XCircle } from "lucide-react";
import { APP_STATUS, cn } from "@/lib/utils";

/* Shared button recipes (strings, so they compose anywhere). */
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-400 px-6 py-3 font-display text-sm font-semibold text-ink-950 transition-all duration-200 hover:bg-brand-300 hover:shadow-glow active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-cream-50/15 px-6 py-3 font-display text-sm font-semibold text-cream-50 transition-all duration-200 hover:border-cream-50/30 hover:bg-cream-50/5 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";

export function Eyebrow({ children, className }) {
  return (
    <p
      className={cn(
        "flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-400",
        className
      )}
    >
      <span className="h-px w-6 bg-brand-400/60" />
      {children}
    </p>
  );
}

export function SectionHeading({ eyebrow, title, desc, className }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {desc && <p className="mt-3 leading-relaxed text-sand-400">{desc}</p>}
    </div>
  );
}

const TONES = {
  amber: "border-brand-400/30 bg-brand-400/10 text-brand-300",
  mint: "border-mint-400/30 bg-mint-400/10 text-mint-500",
  rose: "border-rose-400/30 bg-rose-400/10 text-rose-400",
  lilac: "border-lilac-400/30 bg-lilac-400/10 text-lilac-400",
};

const STATUS_ICONS = {
  amber: Clock,
  mint: CheckCircle2,
  rose: XCircle,
  lilac: Sparkles,
};

export function StatusBadge({ status, className }) {
  const meta = APP_STATUS[status] || APP_STATUS.pending;
  const Icon = STATUS_ICONS[meta.tone] || Clock;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        TONES[meta.tone],
        className
      )}
    >
      <Icon size={12} strokeWidth={2.5} />
      {meta.label}
    </span>
  );
}

export function ProgressBar({ value, className, barClassName }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-cream-50/[0.08]", className)}>
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-300 transition-[width] duration-500",
          barClassName
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
