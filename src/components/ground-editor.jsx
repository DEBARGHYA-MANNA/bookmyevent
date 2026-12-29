"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  BatteryCharging,
  Beer,
  Bot,
  CookingPot,
  Disc3,
  DoorOpen,
  FerrisWheel,
  LogOut,
  MousePointer2,
  Music,
  Presentation,
  Rocket,
  Shapes,
  Sparkles,
  Store,
  Trash2,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { cn, inr } from "@/lib/utils";

const ICONS = {
  Music, Presentation, Disc3, FerrisWheel, CookingPot, Beer,
  Sparkles, Bot, Rocket, BatteryCharging, Wrench, DoorOpen, LogOut,
};

const TYPE_STYLE = {
  stage: "border-brand-400/50 bg-gradient-to-b from-brand-400/25 to-brand-600/10 text-brand-300",
  entry: "border-dashed border-mint-400/50 bg-mint-400/[0.08] text-mint-400",
  exit: "border-dashed border-rose-400/50 bg-rose-400/[0.08] text-rose-400",
  attraction: "border-lilac-400/40 bg-lilac-400/10 text-lilac-400",
  service: "border-cream-50/15 bg-cream-50/[0.05] text-cream-50/45",
};

const PALETTE = [
  { kind: "zone", icon: Store, title: "Stall zone", desc: "Rows × cols of bookable stalls" },
  { kind: "stage", icon: Music, title: "Stage", desc: "Headline mancha or arena" },
  { kind: "entry", icon: DoorOpen, title: "Entry gate", desc: "Where crowds pour in" },
  { kind: "exit", icon: LogOut, title: "Exit gate", desc: "Emergency & closing flow" },
  { kind: "attraction", icon: Sparkles, title: "Attraction", desc: "Wheel, dome, garden…" },
  { kind: "service", icon: Wrench, title: "Service", desc: "Crew, storage, docks" },
];

const FEATURE_DEFAULTS = {
  stage: { label: "Main Stage", icon: "Music", w: 6, h: 2 },
  entry: { label: "Entry Gate", icon: "DoorOpen", w: 3, h: 2 },
  exit: { label: "Exit Gate", icon: "LogOut", w: 3, h: 2 },
  attraction: { label: "Attraction", icon: "Sparkles", w: 2, h: 3 },
  service: { label: "Service Bay", icon: "Wrench", w: 2, h: 2 },
};

const TIERS = ["Premium", "Prime", "Signature", "Standard", "Classic", "Value"];
const ICON_OPTIONS = Object.keys(ICONS);

/* estimated grid-row footprint of a zone block (tiles + header + padding) */
const zoneFootH = (z) => z.rows + 2;

function rectsOf(layout) {
  return [
    ...layout.features.map((f, i) => ({ key: `f${i}`, x: f.x, y: f.y, w: f.w, h: f.h })),
    ...layout.zones.map((z, i) => ({ key: `z${i}`, x: z.x, y: z.y, w: z.w, h: zoneFootH(z) })),
  ];
}

const overlaps = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function findSpot(placed, w, h, canvas) {
  for (let y = 0; y + h <= canvas.rows; y++) {
    for (let x = 0; x + w <= canvas.cols; x++) {
      const r = { x, y, w, h };
      if (!placed.some((p) => overlaps(r, p))) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

export default function GroundEditor({ layout, onChange }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const [sel, setSel] = useState(null); // { kind: "f" | "z", index }

  const { canvas } = layout;
  const pct = (n, total) => `${(n / total) * 100}%`;

  const collisions = useMemo(() => {
    const rects = rectsOf(layout);
    const bad = new Set();
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++)
        if (overlaps(rects[i], rects[j])) {
          bad.add(rects[i].key);
          bad.add(rects[j].key);
        }
    return bad;
  }, [layout]);

  const stallTotal = useMemo(
    () => layout.zones.reduce((a, z) => a + z.rows * z.cols, 0),
    [layout.zones]
  );

  /* ---------------------------- actions ---------------------------- */

  const addBlock = useCallback(
    (kind) => {
      if (kind === "zone") {
        const used = new Set(layout.zones.map((z) => z.id));
        const letter = [..."ABCDEFGH"].find((l) => !used.has(l));
        if (!letter) return;
        const zone = {
          id: letter,
          name: `Zone ${letter}`,
          tier: "Standard",
          price: 8000,
          rows: 2,
          cols: 4,
          w: 5,
        };
        const spot = findSpot(rectsOf(layout), zone.w, zoneFootH(zone), canvas);
        zone.x = spot.x;
        zone.y = spot.y;
        onChange({ ...layout, zones: [...layout.zones, zone] });
        setSel({ kind: "z", index: layout.zones.length });
        return;
      }
      const feature = { type: kind, ...FEATURE_DEFAULTS[kind] };
      const spot = findSpot(rectsOf(layout), feature.w, feature.h, canvas);
      feature.x = spot.x;
      feature.y = spot.y;
      onChange({ ...layout, features: [...layout.features, feature] });
      setSel({ kind: "f", index: layout.features.length });
    },
    [layout, canvas, onChange]
  );

  const startDrag = useCallback(
    (e, kind, index) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      setSel({ kind, index });
      const rect = canvasRef.current.getBoundingClientRect();
      const cw = rect.width / canvas.cols;
      const ch = rect.height / canvas.rows;
      const item = kind === "f" ? layout.features[index] : layout.zones[index];
      const { clientX: sx, clientY: sy } = e;
      const { x: ox, y: oy } = item;

      const onMove = (ev) => {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          const dx = Math.round((ev.clientX - sx) / cw);
          const dy = Math.round((ev.clientY - sy) / ch);
          if (!dx && !dy) return;
          const w = item.w;
          const h = kind === "f" ? item.h : zoneFootH(item);
          const nx = Math.min(canvas.cols - w, Math.max(0, ox + dx));
          const ny = Math.min(canvas.rows - h, Math.max(0, oy + dy));
          if (kind === "f") {
            onChange({
              ...layout,
              features: layout.features.map((f, i) => (i === index ? { ...f, x: nx, y: ny } : f)),
            });
          } else {
            onChange({
              ...layout,
              zones: layout.zones.map((z, i) => (i === index ? { ...z, x: nx, y: ny } : z)),
            });
          }
        });
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        cancelAnimationFrame(rafRef.current);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp, { once: true });
    },
    [layout, canvas, onChange]
  );

  const patchFeature = (patch) =>
    onChange({
      ...layout,
      features: layout.features.map((f, i) => (i === sel.index ? { ...f, ...patch } : f)),
    });

  const patchZone = (patch) => {
    onChange({
      ...layout,
      zones: layout.zones.map((z, i) => {
        if (i !== sel.index) return z;
        const next = { ...z, ...patch };
        next.w = Math.min(12, Math.max(4, next.cols + 1));
        next.x = Math.min(canvas.cols - next.w, Math.max(0, next.x));
        next.y = Math.min(canvas.rows - zoneFootH(next), Math.max(0, next.y));
        return next;
      }),
    });
  };

  const removeSelected = () => {
    if (!sel) return;
    if (sel.kind === "f")
      onChange({ ...layout, features: layout.features.filter((_, i) => i !== sel.index) });
    else onChange({ ...layout, zones: layout.zones.filter((_, i) => i !== sel.index) });
    setSel(null);
  };

  const selFeature = sel?.kind === "f" ? layout.features[sel.index] : null;
  const selZone = sel?.kind === "z" ? layout.zones[sel.index] : null;

  /* ----------------------------- render ----------------------------- */

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
      {/* palette */}
      <div className="surface h-fit rounded-3xl p-4 lg:sticky lg:top-24">
        <p className="flex items-center gap-2 font-display text-sm font-bold">
          <Shapes size={15} className="text-brand-300" /> Building blocks
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
          {PALETTE.map((b) => (
            <button
              key={b.kind}
              type="button"
              onClick={() => addBlock(b.kind)}
              className="group flex items-center gap-2.5 rounded-xl border border-cream-50/[0.09] bg-cream-50/[0.02] px-3 py-2.5 text-left transition hover:border-brand-400/50 hover:bg-brand-400/[0.06]"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream-50/[0.06] text-cream-50/70 transition group-hover:bg-brand-400/15 group-hover:text-brand-300">
                <b.icon size={15} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold">{b.title}</span>
                {b.desc && (
                  <span className="hidden text-[10px] leading-tight text-sand-500 lg:block">
                    {b.desc}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            onChange({ ...layout, features: [], zones: [] });
            setSel(null);
          }}
          className="mt-3 w-full rounded-xl border border-cream-50/[0.09] px-3 py-2 text-[11px] font-semibold text-sand-500 transition hover:border-rose-400/40 hover:text-rose-400"
        >
          Clear canvas
        </button>
      </div>

      {/* canvas */}
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sand-500">
          <span className="flex items-center gap-1.5">
            <MousePointer2 size={12} className="text-brand-300" />
            Drag blocks to move · they snap to the grid
          </span>
          <span className="flex items-center gap-3">
            <span>{layout.zones.length} zones · {stallTotal} stalls · {layout.features.length} blocks</span>
            {collisions.size > 0 && (
              <span className="flex items-center gap-1 text-rose-400">
                <TriangleAlert size={12} /> {collisions.size / 2} overlap{collisions.size > 2 ? "s" : ""}
              </span>
            )}
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl">
          <div
            ref={canvasRef}
            onPointerDown={() => setSel(null)}
            className="dotted-ground relative aspect-[24/17] min-w-[760px] touch-none overflow-hidden rounded-2xl border border-cream-50/[0.09] bg-ink-900/70 select-none"
          >
            <span className="absolute left-2 top-2 text-[9px] font-bold uppercase tracking-widest text-cream-50/30">
              N ↑
            </span>

            {layout.features.map((f, i) => {
              const Icon = ICONS[f.icon] || Sparkles;
              const key = `f${i}`;
              const isSel = sel?.kind === "f" && sel.index === i;
              return (
                <div
                  key={key}
                  onPointerDown={(e) => startDrag(e, "f", i)}
                  style={{ left: pct(f.x, canvas.cols), top: pct(f.y, canvas.rows), width: pct(f.w, canvas.cols), height: pct(f.h, canvas.rows) }}
                  className={cn(
                    "absolute flex cursor-grab flex-col items-center justify-center gap-0.5 rounded-lg border p-1 text-center transition-shadow active:cursor-grabbing",
                    TYPE_STYLE[f.type],
                    isSel && "z-20 ring-2 ring-brand-300",
                    collisions.has(key) && "ring-2 ring-rose-400"
                  )}
                >
                  <Icon size={13} className="pointer-events-none shrink-0" />
                  <span className="pointer-events-none w-full truncate px-0.5 text-[8px] font-bold uppercase tracking-wider">
                    {f.label}
                  </span>
                  {isSel && <DeleteBtn onClick={removeSelected} />}
                </div>
              );
            })}

            {layout.zones.map((z, i) => {
              const key = `z${i}`;
              const isSel = sel?.kind === "z" && sel.index === i;
              return (
                <div
                  key={key}
                  onPointerDown={(e) => startDrag(e, "z", i)}
                  style={{ left: pct(z.x, canvas.cols), top: pct(z.y, canvas.rows), width: pct(z.w, canvas.cols) }}
                  className={cn(
                    "absolute cursor-grab rounded-lg border border-brand-400/25 bg-ink-950/70 p-1 transition-shadow active:cursor-grabbing",
                    isSel && "z-20 ring-2 ring-brand-300",
                    collisions.has(key) && "ring-2 ring-rose-400"
                  )}
                >
                  <div className="pointer-events-none mb-1 flex items-center justify-between px-0.5">
                    <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-wide text-brand-300">
                      <span className="grid h-3 w-3 place-items-center rounded bg-brand-400/25">{z.id}</span>
                      <span className="max-w-[90px] truncate">{z.name}</span>
                    </span>
                    <span className="text-[8px] tabular-nums text-cream-50/40">{z.rows * z.cols}</span>
                  </div>
                  <div
                    className="pointer-events-none grid gap-[3px]"
                    style={{ gridTemplateColumns: `repeat(${z.cols}, minmax(0,1fr))` }}
                  >
                    {Array.from({ length: z.rows * z.cols }, (_, t) => (
                      <span key={t} className="aspect-square rounded-[3px] border border-cream-50/15 bg-cream-50/[0.05]" />
                    ))}
                  </div>
                  {isSel && <DeleteBtn onClick={removeSelected} />}
                </div>
              );
            })}

            {layout.features.length === 0 && layout.zones.length === 0 && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center text-xs text-cream-50/30">
                Empty ground — add a stall zone from the palette to begin.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* inspector */}
      <div className="surface h-fit rounded-3xl p-4 lg:sticky lg:top-24">
        <p className="font-display text-sm font-bold">Inspector</p>

        {!selFeature && !selZone && (
          <p className="mt-3 text-[11px] leading-relaxed text-sand-500">
            Select any block on the canvas to rename it, resize it, set stall
            pricing, or delete it.
          </p>
        )}

        {selFeature && (
          <div className="mt-4 space-y-3.5">
            <p className="rounded-lg bg-cream-50/[0.04] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sand-400">
              {selFeature.type} block
            </p>
            <Field label="Label">
              <input
                value={selFeature.label}
                onChange={(e) => patchFeature({ label: e.target.value })}
                className={inputCls}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Width · ${selFeature.w} cells`}>
                <input
                  type="range" min="1" max="8" value={selFeature.w}
                  onChange={(e) => patchFeature({ w: +e.target.value, x: Math.min(selFeature.x, canvas.cols - +e.target.value) })}
                  className="w-full accent-brand-400"
                />
              </Field>
              <Field label={`Height · ${selFeature.h}`}>
                <input
                  type="range" min="1" max="4" value={selFeature.h}
                  onChange={(e) => patchFeature({ h: +e.target.value })}
                  className="w-full accent-brand-400"
                />
              </Field>
            </div>
            <Field label="Icon">
              <select
                value={selFeature.icon || "Sparkles"}
                onChange={(e) => patchFeature({ icon: e.target.value })}
                className={cn(inputCls, "appearance-none")}
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic} className="bg-ink-900">{ic}</option>
                ))}
              </select>
            </Field>
            <RemoveBtn onClick={removeSelected} />
          </div>
        )}

        {selZone && (
          <div className="mt-4 space-y-3.5">
            <p className="rounded-lg bg-brand-400/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-300">
              Stall zone {selZone.id} · {selZone.rows * selZone.cols} stalls
            </p>
            <Field label="Zone name">
              <input value={selZone.name} onChange={(e) => patchZone({ name: e.target.value })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tier">
                <select
                  value={selZone.tier}
                  onChange={(e) => patchZone({ tier: e.target.value })}
                  className={cn(inputCls, "appearance-none")}
                >
                  {TIERS.map((t) => (
                    <option key={t} value={t} className="bg-ink-900">{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Price / stall ₹">
                <input
                  type="number" min="500" step="500" value={selZone.price}
                  onChange={(e) => patchZone({ price: Math.max(500, +e.target.value || 0) })}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Rows · ${selZone.rows}`}>
                <input
                  type="range" min="1" max="6" value={selZone.rows}
                  onChange={(e) => patchZone({ rows: +e.target.value })}
                  className="w-full accent-brand-400"
                />
              </Field>
              <Field label={`Columns · ${selZone.cols}`}>
                <input
                  type="range" min="2" max="10" value={selZone.cols}
                  onChange={(e) => patchZone({ cols: +e.target.value })}
                  className="w-full accent-brand-400"
                />
              </Field>
            </div>
            <p className="text-[11px] leading-relaxed text-sand-500">
              Zone value if full:{" "}
              <span className="font-semibold text-cream-50/80">
                {inr(selZone.price * selZone.rows * selZone.cols)}
              </span>
            </p>
            <RemoveBtn onClick={removeSelected} />
          </div>
        )}
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-cream-50/[0.12] bg-ink-900 px-3 py-2 text-xs text-cream-50 outline-none transition focus:border-brand-400/60";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-sand-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function DeleteBtn({ onClick }) {
  return (
    <button
      type="button"
      aria-label="Delete block"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="absolute -right-1.5 -top-1.5 z-30 grid h-5 w-5 place-items-center rounded-full bg-rose-400 text-ink-950 shadow-lg transition hover:scale-110"
    >
      <Trash2 size={10} />
    </button>
  );
}

function RemoveBtn({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-400/[0.06] px-3 py-2 text-[11px] font-semibold text-rose-400 transition hover:bg-rose-400/15"
    >
      <Trash2 size={12} /> Remove block
    </button>
  );
}
