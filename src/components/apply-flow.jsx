"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eraser,
  MoveDown,
  MoveUp,
  PartyPopper,
  ShieldCheck,
  X,
} from "lucide-react";
import StallMap from "@/components/stall-map";
import { useEventBoard, useStore } from "@/lib/store";
import { stallZone } from "@/lib/data";
import { ORDINALS, appId, cn, dateRange, inr } from "@/lib/utils";
import { btnGhost, btnPrimary } from "@/components/ui";

const STEPS = ["Pick 3 stalls", "Your details", "Review & submit"];

const inputCls =
  "w-full rounded-xl border border-cream-50/[0.12] bg-ink-900 px-4 py-3 text-sm text-cream-50 outline-none transition placeholder:text-cream-50/30 focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/15";

export default function ApplyFlow({ event, layout }) {
  const { statuses } = useEventBoard(event.id);
  const { submit, settings } = useStore();

  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState([]);
  const [form, setForm] = useState({
    businessName: "",
    vendorName: "",
    email: "",
    phone: "",
    category: event.categories[0],
    setup: "",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  /* ------------------------- stall picking ------------------------- */
  const pick = useCallback((id) => {
    setPrefs((p) => {
      if (p.includes(id)) return p.filter((x) => x !== id);
      return p.length >= 3 ? p : [...p, id];
    });
  }, []);

  const move = useCallback((i, dir) => {
    setPrefs((p) => {
      const j = i + dir;
      if (j < 0 || j >= p.length) return p;
      const next = [...p];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }, []);

  const set = useCallback(
    (key) => (e) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((er) => ({ ...er, [key]: undefined }));
    },
    []
  );

  const validate = useCallback(() => {
    const er = {};
    if (!form.businessName.trim()) er.businessName = "Business name is required";
    if (!form.vendorName.trim()) er.vendorName = "Contact person is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = "Enter a valid email";
    if (form.phone.replace(/\D/g, "").length < 10) er.phone = "Enter a 10-digit phone number";
    setErrors(er);
    return Object.keys(er).length === 0;
  }, [form]);

  const review = useMemo(
    () =>
      prefs.map((id) => {
        const zone = stallZone(layout, id);
        return { id, zone };
      }),
    [prefs, layout]
  );

  const topFee = useMemo(
    () => Math.max(0, ...review.map((r) => r.zone?.price || 0)),
    [review]
  );

  const handleSubmit = useCallback(() => {
    const app = {
      id: appId(),
      mine: true,
      eventId: event.id,
      ...form,
      preferences: prefs,
      status: "pending",
      allottedStallId: null,
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    submit(app);
    setSubmitted(app);
  }, [event.id, form, prefs, submit]);

  /* ----------------------------- success ---------------------------- */
  if (submitted) {
    return (
      <Shell event={event}>
        <div className="mx-auto max-w-2xl">
          <div className="surface flex flex-col items-center rounded-[2.5rem] px-8 py-14 text-center">
            <span className="animate-pulse-soft grid h-20 w-20 place-items-center rounded-full bg-brand-400/15 text-brand-300 shadow-glow">
              <PartyPopper size={34} />
            </span>
            <h1 className="mt-7 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Application submitted
            </h1>
            <p className="mt-2 font-mono text-sm tracking-wider text-brand-300">
              {submitted.id}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-sand-400">
              {event.organizer.name} reviews applications in order. The moment
              you&apos;re approved, your{" "}
              <span className="text-cream-50">highest-ranked stall that&apos;s still
              free</span>{" "}
              is allotted automatically. If all three are gone, you&apos;ll get to
              pick from the remaining stalls on the ground plan.
            </p>

            <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-2">
              {review.map((r, i) => (
                <span
                  key={r.id}
                  className="rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-2 text-xs font-semibold text-brand-300"
                >
                  {ORDINALS[i]} · {r.id} · {r.zone?.name} · {inr(r.zone?.price || 0)}
                </span>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/applications" className={btnPrimary}>
                Track in My bookings <ArrowRight size={15} />
              </Link>
              <Link href={`/events/${event.id}`} className={btnGhost}>
                Back to event
              </Link>
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  /* ------------------------------ wizard ----------------------------- */
  return (
    <Shell event={event}>
      {/* stepper */}
      <ol className="mx-auto mb-8 flex max-w-md items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2", i < 2 && "flex-1")}>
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
            <span
              className={cn(
                "hidden text-xs font-semibold sm:block",
                step === i ? "text-cream-50" : "text-cream-50/40"
              )}
            >
              {label}
            </span>
            {i < 2 && <span className="h-px flex-1 bg-cream-50/10" />}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* map */}
        <StallMap
          layout={layout}
          statuses={statuses}
          selectedIds={prefs}
          onPick={pick}
          interactive={step === 0}
        />

        {/* side panel */}
        <div className="surface h-fit rounded-3xl p-6 lg:sticky lg:top-24">
          {step === 0 && (
            <>
              <h2 className="font-display text-xl font-bold">Choose your 3 stalls</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sand-400">
                Tap stalls on the plan in order of preference —{" "}
                <span className="text-cream-50/80">1st choice gets priority</span>{" "}
                during allotment. Taken stalls are locked.
              </p>

              <div className="mt-5 space-y-2.5">
                {[0, 1, 2].map((i) => {
                  const picked = review[i];
                  return picked ? (
                    <div
                      key={i}
                      className="flex items-center gap-2 rounded-2xl border border-brand-400/30 bg-brand-400/[0.08] p-2 pl-3"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-400 font-display text-[11px] font-bold text-ink-950">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {picked.id}
                          <span className="ml-2 text-xs font-medium text-sand-400">
                            {picked.zone?.name}
                          </span>
                        </p>
                        <p className="text-[11px] text-brand-300">
                          {ORDINALS[i]} choice · {inr(picked.zone?.price || 0)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => move(i, -1)}
                        disabled={i === 0}
                        aria-label="Move up"
                        className="grid h-7 w-7 place-items-center rounded-lg text-cream-50/50 transition hover:bg-cream-50/10 disabled:opacity-20"
                      >
                        <MoveUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, 1)}
                        disabled={i === prefs.length - 1}
                        aria-label="Move down"
                        className="grid h-7 w-7 place-items-center rounded-lg text-cream-50/50 transition hover:bg-cream-50/10 disabled:opacity-20"
                      >
                        <MoveDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => pick(picked.id)}
                        aria-label="Remove"
                        className="grid h-7 w-7 place-items-center rounded-lg text-cream-50/50 transition hover:bg-rose-400/15 hover:text-rose-400"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-2xl border border-dashed border-cream-50/15 px-3 py-3.5 text-sm text-cream-50/35"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-cream-50/15 font-display text-[11px] font-bold">
                        {i + 1}
                      </span>
                      {i === 0 && prefs.length === 0
                        ? "Tap a stall on the plan…"
                        : `Pick your ${ORDINALS[i]} choice`}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPrefs([])}
                  disabled={!prefs.length}
                  className={cn(btnGhost, "flex-1 px-4")}
                >
                  <Eraser size={15} /> Clear
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={prefs.length < 3}
                  className={cn(btnPrimary, "flex-[2] px-4")}
                >
                  Continue <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="font-display text-xl font-bold">Your details</h2>
              <p className="mt-1.5 text-[13px] text-sand-400">
                This goes to {event.organizer.name} with your three preferences.
              </p>

              <div className="mt-5 space-y-3.5">
                <Field label="Business / brand name" error={errors.businessName}>
                  <input
                    className={inputCls}
                    placeholder="e.g. Chatori Chaat Co."
                    value={form.businessName}
                    onChange={set("businessName")}
                  />
                </Field>
                <Field label="Contact person" error={errors.vendorName}>
                  <input
                    className={inputCls}
                    placeholder="Full name"
                    value={form.vendorName}
                    onChange={set("vendorName")}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3.5">
                  <Field label="Email" error={errors.email}>
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="you@brand.in"
                      value={form.email}
                      onChange={set("email")}
                    />
                  </Field>
                  <Field label="Phone" error={errors.phone}>
                    <input
                      inputMode="tel"
                      className={inputCls}
                      placeholder="98XXXXXXXX"
                      value={form.phone}
                      onChange={set("phone")}
                    />
                  </Field>
                </div>
                <Field label="Category">
                  <select className={cn(inputCls, "appearance-none")} value={form.category} onChange={set("category")}>
                    {event.categories.map((c) => (
                      <option key={c} value={c} className="bg-ink-900">
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Setup & power needs" hint="optional">
                  <input
                    className={inputCls}
                    placeholder="e.g. 1 food truck · 3 kVA power"
                    value={form.setup}
                    onChange={set("setup")}
                  />
                </Field>
                <Field label="Pitch to the organizer" hint="optional">
                  <textarea
                    rows={3}
                    className={cn(inputCls, "resize-none")}
                    placeholder="What will visitors love about your stall?"
                    value={form.note}
                    onChange={set("note")}
                  />
                </Field>
              </div>

              <div className="mt-6 flex gap-2.5">
                <button type="button" onClick={() => setStep(0)} className={cn(btnGhost, "flex-1 px-4")}>
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => validate() && setStep(2)}
                  className={cn(btnPrimary, "flex-[2] px-4")}
                >
                  Review <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display text-xl font-bold">Review &amp; submit</h2>
              <p className="mt-1.5 text-[13px] text-sand-400">
                {event.name} · {dateRange(event.startDate, event.endDate)}
              </p>

              <div className="mt-5 space-y-2">
                {review.map((r, i) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-cream-50/10 bg-cream-50/[0.03] px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-brand-400/15 font-display text-[10px] font-bold text-brand-300">
                        {i + 1}
                      </span>
                      {r.id}
                      <span className="text-xs text-sand-400">{r.zone?.name}</span>
                    </span>
                    <span className="font-semibold text-cream-50/80">{inr(r.zone?.price || 0)}</span>
                  </div>
                ))}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-cream-50/10 p-3.5 text-xs">
                <Row k="Business" v={form.businessName} />
                <Row k="Contact" v={form.vendorName} />
                <Row k="Category" v={form.category} />
                <Row k="Phone" v={form.phone} />
              </dl>

              <div className="mt-4 rounded-xl border border-mint-400/25 bg-mint-400/[0.06] p-3.5 text-xs leading-relaxed text-cream-200/80">
                <ShieldCheck size={14} className="mr-1.5 inline text-mint-400" />
                Nothing to pay now. On approval, the allotment fee is{" "}
                <span className="font-semibold text-cream-50">up to {inr(topFee)}</span>{" "}
                depending on which preference lands. Invoices include{" "}
                {settings.commissionPct}% platform fee + {settings.gstPct}% GST.
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-sand-400">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-400"
                />
                I agree to the organizer&apos;s stall terms, refund rules and on-ground
                code of conduct.
              </label>

              <div className="mt-6 flex gap-2.5">
                <button type="button" onClick={() => setStep(1)} className={cn(btnGhost, "flex-1 px-4")}>
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!agreed}
                  className={cn(btnPrimary, "flex-[2] px-4")}
                >
                  Submit application
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ event, children }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-28 sm:px-6">
      <Link
        href={`/events/${event.id}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-cream-50/70 transition-colors hover:text-brand-300"
      >
        <ArrowLeft size={15} /> {event.name}
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Apply for a stall
          </h1>
          <p className="mt-2 text-sm text-sand-400">
            {event.venue}, {event.city} · {dateRange(event.startDate, event.endDate)} ·{" "}
            by {event.organizer.name}
          </p>
        </div>
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-xs font-semibold text-cream-50/70">
        {label}
        {hint && <span className="font-normal text-cream-50/30">{hint}</span>}
      </span>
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
