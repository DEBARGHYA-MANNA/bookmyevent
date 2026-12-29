"use client";

import { memo, useMemo } from "react";
import {
  BatteryCharging,
  Beer,
  Bot,
  CookingPot,
  Disc3,
  DoorOpen,
  FerrisWheel,
  LogOut,
  Music,
  Presentation,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import { cn, inr } from "@/lib/utils";

const ICONS = {
  Music, Disc3, FerrisWheel, CookingPot, Beer,
  Presentation, Bot, Rocket, BatteryCharging, Sparkles,
};

const FEATURE_STYLES = {
  stage:
    "border-brand-400/40 bg-gradient-to-b from-brand-400/25 to-brand-600/10 text-brand-300",
  entry: "border-dashed border-mint-400/50 bg-mint-400/[0.08] text-mint-400",
  exit: "border-dashed border-rose-400/50 bg-rose-400/[0.08] text-rose-400",
  attraction: "border-lilac-400/35 bg-lilac-400/10 text-lilac-400",
  service: "border-cream-50/15 bg-cream-50/[0.04] text-cream-50/40",
};

const FEATURE_ICONS = { entry: DoorOpen, exit: LogOut, service: Wrench };

/* ------------------------------------------------------------------ */
/*  Single stall tile — memoized so 150+ tiles never re-render idly   */
/* ------------------------------------------------------------------ */
const StallTile = memo(function StallTile({
  id,
  num,
  status,
  rank,
  interactive,
  numbered,
  onPick,
}) {
  const taken = status === "booked";
  return (
    <button
      type="button"
      disabled={taken || !interactive}
      onClick={() => onPick?.(id)}
      title={taken ? `${id} · already taken` : `${id} · tap to pick`}
      className={cn(
        "relative grid aspect-square min-w-0 place-items-center rounded-[6px] border text-[9px] font-semibold transition-all duration-150 sm:text-[10px]",
        taken && "cursor-not-allowed border-cream-50/[0.06] bg-cream-50/[0.02] text-cream-50/20",
        !taken && rank > 0 &&
          "scale-[1.06] border-brand-400 bg-gradient-to-br from-brand-300 to-brand-500 text-ink-950 shadow-glow",
        !taken && rank === 0 && !interactive && "border-cream-50/12 bg-cream-50/[0.03] text-cream-50/40",
        !taken && rank === 0 && interactive &&
          "border-cream-50/15 bg-cream-50/[0.05] text-cream-50/60 hover:-translate-y-[3px] hover:border-brand-400/80 hover:bg-brand-400/15 hover:text-cream-50"
      )}
    >
      {num}
      {numbered && rank > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-ink-950 text-[9px] font-bold text-brand-300 ring-1 ring-brand-400/60">
          {rank}
        </span>
      )}
    </button>
  );
});

/* ------------------------------------------------------------------ */
/*  A zone = one rectangular block of stalls with its own header      */
/* ------------------------------------------------------------------ */
function ZoneBlock({ zone, canvas, statuses, ranks, interactive, numbered, onPick }) {
  const stalls = useMemo(() => {
    const total = zone.rows * zone.cols;
    return Array.from({ length: total }, (_, i) => {
      const id = `${zone.id}-${i + 1}`;
      return { id, num: i + 1, status: statuses[id] || "available" };
    });
  }, [zone, statuses]);

  const left = useMemo(
    () => stalls.filter((s) => s.status === "available").length,
    [stalls]
  );

  const style = {
    left: `${(zone.x / canvas.cols) * 100}%`,
    top: `${(zone.y / canvas.rows) * 100}%`,
    width: `${(zone.w / canvas.cols) * 100}%`,
  };

  return (
    <div style={style} className="absolute">
      <div className="mb-1 flex items-center justify-between gap-1 px-0.5">
        <span className="flex min-w-0 items-center gap-1">
          <span className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded bg-brand-400/20 text-[8px] font-bold text-brand-300">
            {zone.id}
          </span>
          <span className="truncate text-[9px] font-semibold uppercase tracking-wide text-cream-50/70">
            {zone.name}
          </span>
        </span>
        <span className="shrink-0 text-[8px] tabular-nums text-cream-50/40">
          {inr(zone.price)} · {left} left
        </span>
      </div>
      <div
        className="grid gap-[3px] rounded-lg border border-cream-50/10 bg-ink-950/60 p-1.5"
        style={{ gridTemplateColumns: `repeat(${zone.cols}, minmax(0, 1fr))` }}
      >
        {stalls.map((s) => (
          <StallTile
            key={s.id}
            id={s.id}
            num={s.num}
            status={s.status}
            rank={ranks.get(s.id) || 0}
            interactive={interactive}
            numbered={numbered}
            onPick={onPick}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Non-stall features: stage, entries, attractions, service areas    */
/* ------------------------------------------------------------------ */
function FeatureBlock({ f, canvas }) {
  const Icon = FEATURE_ICONS[f.type] || ICONS[f.icon] || Sparkles;
  const style = {
    left: `${(f.x / canvas.cols) * 100}%`,
    top: `${(f.y / canvas.rows) * 100}%`,
    width: `${(f.w / canvas.cols) * 100}%`,
    height: `${(f.h / canvas.rows) * 100}%`,
  };
  return (
    <div
      style={style}
      className={cn(
        "pointer-events-none absolute flex flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg border p-1 text-center",
        FEATURE_STYLES[f.type]
      )}
    >
      {f.type === "stage" && (
        <span className="absolute inset-x-0 top-0 h-1 bg-[repeating-linear-gradient(90deg,rgba(246,169,40,.55)_0px,rgba(246,169,40,.55)_5px,transparent_5px,transparent_9px)]" />
      )}
      <Icon size={13} strokeWidth={2.2} className="shrink-0" />
      <span className="w-full truncate px-0.5 text-[8px] font-bold uppercase leading-tight tracking-wider sm:text-[9px]">
        {f.label}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Public map                                                        */
/* ------------------------------------------------------------------ */
const StallMap = memo(function StallMap({
  layout,
  statuses,
  selectedIds = [],
  onPick,
  interactive = true,
  numbered = true,
  className,
}) {
  const { canvas } = layout;
  const ranks = useMemo(
    () => new Map(selectedIds.map((id, i) => [id, i + 1])),
    [selectedIds]
  );

  return (
    <div className={cn("surface overflow-hidden rounded-3xl", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-cream-50/[0.08] px-4 py-3 sm:px-5">
        <p className="font-display text-sm font-semibold">
          Ground plan <span className="text-cream-50/35">· tap like movie seats</span>
        </p>
        <Legend />
      </div>

      <div className="overflow-x-auto">
        <div className="dotted-ground relative m-3 min-w-[840px] overflow-hidden rounded-2xl border border-cream-50/[0.07] bg-ink-900/70 sm:m-4">
          {/* aspect keeps the authored 24×17 coordinate system honest */}
          <div className="relative aspect-[24/17]">
            <span className="absolute left-2 top-2 select-none text-[9px] font-bold uppercase tracking-widest text-cream-50/30">
              N ↑
            </span>
            {layout.features.map((f) => (
              <FeatureBlock key={f.label} f={f} canvas={canvas} />
            ))}
            {layout.zones.map((z) => (
              <ZoneBlock
                key={z.id}
                zone={z}
                canvas={canvas}
                statuses={statuses}
                ranks={ranks}
                interactive={interactive}
                numbered={numbered}
                onPick={onPick}
              />
            ))}
          </div>
        </div>
      </div>

      <p className="px-4 pb-3 text-[11px] text-cream-50/35 sm:hidden">
        Swipe sideways to explore the full ground →
      </p>
    </div>
  );
});

function Legend() {
  const items = [
    { label: "Available", cls: "border-cream-50/20 bg-cream-50/[0.06]" },
    { label: "Picked", cls: "border-brand-400 bg-gradient-to-br from-brand-300 to-brand-500" },
    { label: "Taken", cls: "border-cream-50/[0.06] bg-cream-50/[0.02]" },
    { label: "Stage", cls: "border-brand-400/40 bg-brand-400/20" },
    { label: "Entry", cls: "border-dashed border-mint-400/50 bg-mint-400/10" },
    { label: "Exit", cls: "border-dashed border-rose-400/50 bg-rose-400/10" },
    { label: "Attraction", cls: "border-lilac-400/35 bg-lilac-400/10" },
  ];
  return (
    <div className="hidden flex-wrap items-center gap-3 sm:flex">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5 text-[10px] font-medium text-cream-50/50">
          <span className={cn("h-3 w-3 rounded-[4px] border", i.cls)} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export default StallMap;
