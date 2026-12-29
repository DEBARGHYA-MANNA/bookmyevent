"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  IndianRupee,
  LayoutTemplate,
  MapPin,
  PartyPopper,
  Plus,
  Satellite,
  Store,
  TriangleAlert,
} from "lucide-react";
import GroundEditor from "@/components/ground-editor";
import {
  ACCENT_BY_CATEGORY,
  DEFAULT_PERKS,
  IMAGE_BY_CATEGORY,
  LOCATIONS,
  TEMPLATES,
  VENDOR_CATEGORIES,
  blankLayout,
  minPrice,
  slugify,
  totalStalls,
} from "@/lib/data";
import { useCurrentOrganizer, useStore } from "@/lib/store";
import { cn, dateRange, inr } from "@/lib/utils";
import { btnGhost, btnPrimary } from "@/components/ui";

const STEPS = ["Event basics", "Ground source", "Design the ground", "Review & publish"];
const clone = (o) => JSON.parse(JSON.stringify(o));

const templateLayout = (tid) => {
  const t = TEMPLATES.find((x) => x.id === tid) || TEMPLATES[0];
  return { canvas: { cols: 24, rows: 17 }, features: clone(t.features), zones: clone(t.zones), booked: [] };
};

const inputCls =
  "w-full rounded-xl border border-cream-50/[0.12] bg-ink-900 px-4 py-3 text-sm text-cream-50 outline-none transition placeholder:text-cream-50/30 focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/15";

export default function EventBuilder() {
  const { settings, createEvent } = useStore();
  const organizer = useCurrentOrganizer();

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [basics, setBasics] = useState({
    name: "",
    tagline: "",
    category: "Music",
    area: LOCATIONS[0],
    venue: "",
    startDate: "",
    endDate: "",
    gatesOpen: "10:00 AM onwards",
    footfall: "15000",
    about: "",
  });

  const [source, setSource] = useState("template");
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [mapsAddress, setMapsAddress] = useState("");
  const [mapsState, setMapsState] = useState("idle"); // idle | loading | loaded
  const [mapsError, setMapsError] = useState("");
  const [layout, setLayout] = useState(() => templateLayout(TEMPLATES[0].id));
  const [published, setPublished] = useState(null);
  const mapsTimer = useRef(null);

  useEffect(() => () => clearTimeout(mapsTimer.current), []);

  const today = new Date().toISOString().slice(0, 10);

  const setB = useCallback(
    (key) => (e) => {
      setBasics((b) => ({ ...b, [key]: e.target.value }));
      setErrors((er) => ({ ...er, [key]: undefined }));
    },
    []
  );

  const validateBasics = useCallback(() => {
    const er = {};
    if (basics.name.trim().length < 4) er.name = "Give the event a proper name";
    if (!basics.venue.trim()) er.venue = "Venue / ground name is required";
    if (!basics.startDate) er.startDate = "Pick a start date";
    else if (basics.startDate < today) er.startDate = "Event must be in the future";
    if (!basics.endDate) er.endDate = "Pick an end date";
    else if (basics.endDate < basics.startDate) er.endDate = "Ends before it starts";
    if (Number(basics.footfall) < 500) er.footfall = "Minimum realistic footfall is 500";
    setErrors(er);
    return Object.keys(er).length === 0;
  }, [basics, today]);

  const chooseTemplate = useCallback((tid) => {
    setSource("template");
    setTemplateId(tid);
    setLayout(templateLayout(tid));
  }, []);

  const chooseBlank = useCallback(() => {
    setSource("blank");
    setLayout({ ...blankLayout(), booked: [] });
  }, []);

  const loadFromMaps = useCallback(() => {
    if (mapsAddress.trim().length < 4) {
      setMapsError("Enter an address or paste a Google Maps link");
      return;
    }
    setMapsError("");
    setSource("maps");
    setMapsState("loading");
    clearTimeout(mapsTimer.current);
    mapsTimer.current = setTimeout(() => {
      setMapsState("loaded");
      setLayout(templateLayout("tpl-avenue")); // demo footprint derivation
    }, 1400);
  }, [mapsAddress]);

  const stats = useMemo(
    () => ({
      stalls: totalStalls(layout),
      zones: layout.zones.length,
      blocks: layout.features.length,
      min: layout.zones.length ? minPrice(layout) : 0,
      fullValue: layout.zones.reduce((a, z) => a + z.price * z.rows * z.cols, 0),
      gates: layout.features.filter((f) => f.type === "entry" || f.type === "exit").length,
    }),
    [layout]
  );

  const designProblems = useMemo(() => {
    const p = [];
    if (layout.zones.length === 0) p.push("Add at least one stall zone — vendors can't book an empty ground.");
    if (stats.gates === 0) p.push("Mark at least one entry or exit gate.");
    if (layout.zones.some((z) => !z.price || z.price < 500)) p.push("Every zone needs a stall price (₹500+).");
    return p;
  }, [layout, stats.gates]);

  const publish = useCallback(() => {
    const id = `${slugify(basics.name)}-${Math.random().toString(36).slice(2, 6)}`;
    const cat = basics.category;
    const fromMap = layout.features
      .filter((f) => f.type === "stage" || f.type === "attraction")
      .slice(0, 3)
      .map((f) => ({
        icon: f.icon || "Sparkles",
        name: f.label,
        desc: f.type === "stage" ? "The headline stage of the grounds" : "On-ground attraction",
      }));
    const event = {
      id,
      name: basics.name.trim(),
      tagline: basics.tagline.trim() || `A ${cat.toLowerCase()} weekend at ${basics.venue.trim()}.`,
      category: cat,
      city: basics.area,
      venue: basics.venue.trim(),
      address: `${basics.area}, Kolkata`,
      startDate: basics.startDate,
      endDate: basics.endDate,
      gatesOpen: basics.gatesOpen,
      image: IMAGE_BY_CATEGORY[cat] || "/images/hero.jpg",
      accent: ACCENT_BY_CATEGORY[cat] || "#F6A928",
      footfall: Math.max(500, Number(basics.footfall) || 0),
      published: true,
      featured: false,
      organizerId: organizer.id,
      categories: VENDOR_CATEGORIES[cat] || VENDOR_CATEGORIES.Music,
      about:
        basics.about.trim() ||
        `${basics.name.trim()} takes over ${basics.venue.trim()} in ${basics.area} for a ${cat.toLowerCase()} weekend. Every stall is mapped on the ground plan — vendors pick three preferences and get allotted the best available spot.`,
      attractions: fromMap.length
        ? fromMap
        : [{ icon: "Sparkles", name: "Main Attraction", desc: "On-ground attraction" }],
      perks: DEFAULT_PERKS,
      organizer: {
        name: organizer.name,
        eventsHosted: organizer.eventsHosted + 1,
        rating: organizer.rating ?? "New",
      },
    };
    createEvent(event, { ...layout, booked: [] });
    setPublished(event);
  }, [basics, layout, organizer, createEvent]);

  const startOver = useCallback(() => {
    setPublished(null);
    setStep(0);
    setErrors({});
    setSource("template");
    setTemplateId(TEMPLATES[0].id);
    setLayout(templateLayout(TEMPLATES[0].id));
    setMapsState("idle");
    setMapsAddress("");
    setBasics({
      name: "", tagline: "", category: "Music", area: LOCATIONS[0], venue: "",
      startDate: "", endDate: "", gatesOpen: "10:00 AM onwards", footfall: "15000", about: "",
    });
  }, []);

  /* ------------------------------ success ------------------------------ */
  if (published) {
    return (
      <Shell step={4}>
        <div className="surface mx-auto flex max-w-2xl flex-col items-center rounded-[2.5rem] px-8 py-14 text-center">
          <span className="animate-pulse-soft grid h-20 w-20 place-items-center rounded-full bg-mint-400/15 text-mint-400">
            <PartyPopper size={34} />
          </span>
          <h1 className="mt-7 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {published.name} is live
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-sand-400">
            {dateRange(published.startDate, published.endDate)} · {published.venue},{" "}
            {published.city}. The ground plan with{" "}
            <span className="text-cream-50">{totalStalls(layout)} stalls across{" "}
            {layout.zones.length} zones</span> is accepting vendor applications
            right now on the explore page.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href={`/organizer/events/${published.id}`} className={btnPrimary}>
              Manage applications <ArrowRight size={15} />
            </Link>
            <Link href={`/events/${published.id}`} className={btnGhost}>
              View public page
            </Link>
            <button type="button" onClick={startOver} className={btnGhost}>
              Create another
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ------------------------------ wizard ------------------------------- */
  return (
    <Shell step={step}>
      {step === 0 && (
        <div className="surface mx-auto max-w-3xl rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold">Event basics</h2>
          <p className="mt-1 text-[13px] text-sand-400">
            Published by <span className="font-semibold text-cream-50">{organizer.name}</span>{" "}
            · keep dates in the future so vendors trust the listing.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Event name" error={errors.name} className="sm:col-span-2">
              <input className={inputCls} placeholder="e.g. Ballygunge Winter Flea" value={basics.name} onChange={setB("name")} />
            </Field>
            <Field label="Tagline" className="sm:col-span-2">
              <input className={inputCls} placeholder="One line that sells the vibe" value={basics.tagline} onChange={setB("tagline")} />
            </Field>
            <Field label="Category">
              <select className={cn(inputCls, "appearance-none")} value={basics.category} onChange={setB("category")}>
                {settings.categories.map((c) => (
                  <option key={c} value={c} className="bg-ink-900">{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Area (Kolkata)">
              <select className={cn(inputCls, "appearance-none")} value={basics.area} onChange={setB("area")}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l} className="bg-ink-900">{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Venue / ground name" error={errors.venue} className="sm:col-span-2">
              <input className={inputCls} placeholder="e.g. Rabindra Sarovar Lawns, Gate 2" value={basics.venue} onChange={setB("venue")} />
            </Field>
            <Field label="Starts" error={errors.startDate}>
              <input type="date" min={today} className={inputCls} value={basics.startDate} onChange={setB("startDate")} />
            </Field>
            <Field label="Ends" error={errors.endDate}>
              <input type="date" min={basics.startDate || today} className={inputCls} value={basics.endDate} onChange={setB("endDate")} />
            </Field>
            <Field label="Gates open">
              <input className={inputCls} value={basics.gatesOpen} onChange={setB("gatesOpen")} />
            </Field>
            <Field label="Expected footfall" error={errors.footfall}>
              <input type="number" min="500" step="500" className={inputCls} value={basics.footfall} onChange={setB("footfall")} />
            </Field>
            <Field label="About the event" className="sm:col-span-2">
              <textarea rows={3} className={cn(inputCls, "resize-none")} placeholder="Who's performing, what the crowd is like, why vending here pays off…" value={basics.about} onChange={setB("about")} />
            </Field>
          </div>
          <StepNav onNext={() => validateBasics() && setStep(1)} nextLabel="Choose ground source" />
        </div>
      )}

      {step === 1 && (
        <div className="mx-auto max-w-4xl">
          <div className="grid gap-4 md:grid-cols-3">
            {/* templates */}
            <div className={cn("surface rounded-3xl p-5 md:col-span-2", source === "template" && "border-brand-400/50")}>
              <p className="flex items-center gap-2 font-display font-bold">
                <LayoutTemplate size={16} className="text-brand-300" /> Preloaded grounds
              </p>
              <p className="mt-1 text-[11px] text-sand-500">
                Accurate Kolkata-style ground plans — pick one, remix freely next step.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {TEMPLATES.map((t) => {
                  const active = source === "template" && templateId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => chooseTemplate(t.id)}
                      className={cn(
                        "rounded-2xl border p-2.5 text-left transition",
                        active
                          ? "border-brand-400 bg-brand-400/[0.07]"
                          : "border-cream-50/10 bg-cream-50/[0.02] hover:border-brand-400/40"
                      )}
                    >
                      <MiniMap layout={{ canvas: { cols: 24, rows: 17 }, features: t.features, zones: t.zones }} />
                      <p className="mt-2.5 flex items-center justify-between text-xs font-bold">
                        {t.name}
                        {active && <Check size={13} className="text-brand-300" />}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-sand-500">{t.desc}</p>
                      <p className="mt-1 text-[10px] font-semibold text-brand-300/90">
                        {t.zones.reduce((a, z) => a + z.rows * z.cols, 0)} stalls · {t.zones.length} zones
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {/* blank */}
              <button
                type="button"
                onClick={chooseBlank}
                className={cn(
                  "surface flex-1 rounded-3xl p-5 text-left transition",
                  source === "blank" && "border-brand-400/50 bg-brand-400/[0.05]"
                )}
              >
                <p className="flex items-center gap-2 font-display font-bold">
                  <Plus size={16} className="text-brand-300" /> Blank canvas
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-sand-500">
                  An empty 24 × 17 grid. Place stages, gates and stall zones from
                  scratch with the building blocks.
                </p>
                {source === "blank" && (
                  <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-brand-300">
                    <Check size={12} /> Selected
                  </p>
                )}
              </button>

              {/* maps demo */}
              <div className={cn("surface flex-1 rounded-3xl p-5", source === "maps" && "border-brand-400/50")}>
                <p className="flex items-center gap-2 font-display font-bold">
                  <Satellite size={16} className="text-brand-300" /> Load from Google Maps
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-sand-500">
                  Demo — drop an address or Maps link and we sketch the property
                  footprint for you.
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    className={cn(inputCls, "py-2 text-xs")}
                    placeholder="Eco Park Gate 1, New Town…"
                    value={mapsAddress}
                    onChange={(e) => setMapsAddress(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={loadFromMaps}
                    disabled={mapsState === "loading"}
                    className="shrink-0 rounded-xl bg-brand-400 px-3.5 text-xs font-bold text-ink-950 transition hover:bg-brand-300 disabled:opacity-50"
                  >
                    {mapsState === "loading" ? "Loading…" : "Load"}
                  </button>
                </div>
                {mapsError && <p className="mt-1.5 text-[11px] text-rose-400">{mapsError}</p>}

                {mapsState !== "idle" && (
                  <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-xl border border-cream-50/10">
                    {mapsState === "loading" ? (
                      <div className="dotted-ground grid h-full place-items-center bg-ink-900 text-brand-300">
                        <Satellite size={22} className="animate-pulse-soft" />
                        <span className="sr-only">Locating property…</span>
                      </div>
                    ) : (
                      <>
                        <Image src="/images/maps-demo.jpg" alt="Satellite view of the ground" fill sizes="400px" className="object-cover" />
                        <span className="absolute inset-[18%] rounded-lg border-2 border-dashed border-brand-300/90 bg-brand-400/10" />
                        <span className="absolute left-1/2 top-[22%] -translate-x-1/2 text-brand-300">
                          <MapPin size={18} className="fill-brand-400/40" />
                        </span>
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-ink-950/80 px-2 py-1 text-[9px] font-semibold text-cream-50/90 backdrop-blur">
                          ≈ 0.9 acre · oriented N–S · Expo Avenue plan fitted
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <StepNav onBack={() => setStep(0)} onNext={() => setStep(2)} nextLabel="Open the canvas" />
        </div>
      )}

      {step === 2 && (
        <div>
          <GroundEditor layout={layout} onChange={setLayout} />
          {designProblems.length > 0 && (
            <div className="mt-4 space-y-1.5">
              {designProblems.map((p) => (
                <p key={p} className="flex items-center gap-2 text-xs text-rose-400">
                  <TriangleAlert size={12} /> {p}
                </p>
              ))}
            </div>
          )}
          <StepNav onBack={() => setStep(1)} onNext={() => designProblems.length === 0 && setStep(3)} nextLabel="Review & publish" nextDisabled={designProblems.length > 0} />
        </div>
      )}

      {step === 3 && (
        <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="surface rounded-3xl p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">Event</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold">{basics.name}</h2>
            <p className="mt-1 text-sm text-sand-400">{basics.tagline || `A ${basics.category.toLowerCase()} weekend.`}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <Row k="Category" v={basics.category} />
              <Row k="Dates" v={dateRange(basics.startDate, basics.endDate)} />
              <Row k="Venue" v={basics.venue} />
              <Row k="Area" v={basics.area} />
              <Row k="Gates" v={basics.gatesOpen} />
              <Row k="Footfall" v={`${Number(basics.footfall).toLocaleString("en-IN")}+`} />
            </dl>
            <p className="mt-5 rounded-xl border border-cream-50/10 bg-cream-50/[0.03] p-3.5 text-xs leading-relaxed text-sand-400">
              Goes live on the explore page under{" "}
              <span className="font-semibold text-cream-50">{organizer.name}</span>{" "}
              the moment you publish. Vendors apply with 3 stall preferences;
              approval auto-allots the best open one.
            </p>
          </div>

          <div className="surface rounded-3xl p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">Ground plan</p>
            <div className="mt-3">
              <MiniMap layout={layout} tall />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Chip icon={Store} k={stats.stalls} v="stalls" />
              <Chip icon={MapPin} k={stats.gates} v="gates" />
              <Chip icon={IndianRupee} k={inr(stats.fullValue)} v="if full" />
            </div>
            <ul className="mt-4 space-y-1.5">
              {layout.zones.map((z) => (
                <li key={z.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span className="grid h-4 w-4 place-items-center rounded bg-brand-400/20 text-[9px] font-bold text-brand-300">{z.id}</span>
                    {z.name} · {z.tier}
                  </span>
                  <span className="tabular-nums text-cream-50/70">
                    {z.rows * z.cols} × {inr(z.price)}
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={publish} className={cn(btnPrimary, "mt-6 w-full")}>
              Publish event <ArrowRight size={15} />
            </button>
          </div>

          <div className="lg:col-span-2">
            <StepNav onBack={() => setStep(2)} hideNext />
          </div>
        </div>
      )}
    </Shell>
  );
}

/* ------------------------------- pieces ------------------------------- */

function Shell({ step, children }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-28 sm:px-6">
      <Link
        href="/organizer"
        className="inline-flex items-center gap-2 text-sm font-medium text-cream-50/70 transition-colors hover:text-brand-300"
      >
        <ArrowLeft size={15} /> Organizer console
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        Create an event
      </h1>

      <ol className="mb-8 mt-7 flex max-w-2xl items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2", i < STEPS.length - 1 && "flex-1")}>
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full border font-display text-xs font-bold transition-colors",
                step > i
                  ? "border-mint-400/50 bg-mint-400/15 text-mint-400"
                  : step === i
                    ? "border-brand-400 bg-brand-400 text-ink-950"
                    : "border-cream-50/15 text-cream-50/40"
              )}
            >
              {step > i ? <Check size={14} strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn("hidden text-xs font-semibold sm:block", step === i ? "text-cream-50" : "text-cream-50/40")}>
              {label}
            </span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-cream-50/10" />}
          </li>
        ))}
      </ol>

      {children}
    </section>
  );
}

function StepNav({ onBack, onNext, nextLabel = "Continue", nextDisabled = false, hideNext = false }) {
  return (
    <div className="mt-7 flex items-center justify-between gap-3">
      {onBack ? (
        <button type="button" onClick={onBack} className={btnGhost}>
          Back
        </button>
      ) : (
        <span />
      )}
      {!hideNext && (
        <button type="button" onClick={onNext} disabled={nextDisabled} className={btnPrimary}>
          {nextLabel} <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}

function Field({ label, error, className, children }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-semibold text-cream-50/70">{label}</span>
      {children}
      {error && <span className="mt-1 block text-[11px] font-medium text-rose-400">{error}</span>}
    </label>
  );
}

function Row({ k, v }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold uppercase tracking-wide text-cream-50/35">{k}</dt>
      <dd className="truncate text-cream-50/85">{v}</dd>
    </div>
  );
}

function Chip({ icon: Icon, k, v }) {
  return (
    <div className="rounded-xl border border-cream-50/10 bg-cream-50/[0.03] px-2 py-2.5">
      <Icon size={13} className="mx-auto text-brand-300" />
      <p className="mt-1 font-display text-sm font-bold tabular-nums">{k}</p>
      <p className="text-[9px] font-semibold uppercase tracking-wide text-sand-500">{v}</p>
    </div>
  );
}

/** Scaled-down absolute-positioned ground preview. */
function MiniMap({ layout, tall = false }) {
  const { canvas } = layout;
  const pos = (x, y, w, h) => ({
    left: `${(x / canvas.cols) * 100}%`,
    top: `${(y / canvas.rows) * 100}%`,
    width: `${(w / canvas.cols) * 100}%`,
    height: `${(h / canvas.rows) * 100}%`,
  });
  const FCOLORS = {
    stage: "border-brand-400/60 bg-brand-400/35",
    entry: "border-dashed border-mint-400/60 bg-mint-400/20",
    exit: "border-dashed border-rose-400/60 bg-rose-400/20",
    attraction: "border-lilac-400/50 bg-lilac-400/20",
    service: "border-cream-50/25 bg-cream-50/10",
  };
  return (
    <div
      className={cn(
        "dotted-ground relative overflow-hidden rounded-lg border border-cream-50/10 bg-ink-950/60",
        tall ? "aspect-[24/10]" : "aspect-[16/9]"
      )}
    >
      {layout.features.map((f, i) => (
        <span key={`f${i}`} style={pos(f.x, f.y, f.w, f.h)} className={cn("absolute rounded border", FCOLORS[f.type] || FCOLORS.attraction)} />
      ))}
      {layout.zones.map((z) => (
        <span
          key={z.id}
          style={pos(z.x, z.y, z.w, z.rows + 2)}
          className="absolute rounded border border-cream-50/30 bg-cream-50/[0.07] p-0.5 text-[7px] font-bold text-cream-50/60"
        >
          {z.id}
        </span>
      ))}
    </div>
  );
}
