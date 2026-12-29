"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock3,
  Compass,
  MapPinned,
  RotateCcw,
} from "lucide-react";
import StallMap from "@/components/stall-map";
import { useEventBoard, useEventById, useLayout, useStore } from "@/lib/store";
import { stallZone } from "@/lib/data";
import { ORDINALS, cn, dateRange, inr } from "@/lib/utils";
import { StatusBadge, btnPrimary } from "@/components/ui";

export default function MyApplications() {
  const { applications, hydrated, apiLive, currentUser, reset } = useStore();

  const mine = useMemo(
    () =>
      applications
        .filter((a) => a.mine)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [applications]
  );

  // Live mode RBAC gate: the vendor desk belongs to signed-in vendors.
  if (hydrated && apiLive && currentUser?.role !== "vendor") {
    return (
      <section className="mx-auto max-w-5xl px-6 pb-4 pt-28">
        <div className="surface rounded-[2.5rem] px-8 py-16 text-center">
          <MapPinned size={36} className="mx-auto text-brand-300" />
          <h1 className="mt-5 font-display text-2xl font-bold">Vendors only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            Sign in with a vendor account to see your applications and offers.
          </p>
          <Link href="/login?next=/applications" className={cn(btnPrimary, "mt-7")}>
            Sign in as vendor <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-6 pb-4 pt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-400">
            <span className="h-px w-6 bg-brand-400/60" />
            Vendor desk
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            My bookings
          </h1>
          <p className="mt-2 text-sm text-sand-400">
            Applications submitted from this device, tracked live as organizers
            approve or respond.
          </p>
        </div>
        {hydrated && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full border border-cream-50/15 px-4 py-2 text-xs font-semibold text-sand-400 transition hover:border-rose-400/40 hover:text-rose-400"
          >
            <RotateCcw size={13} /> Reset demo data
          </button>
        )}
      </div>

      <div className="mt-10 space-y-5">
        {mine.length === 0 ? (
          <div className="surface rounded-[2.5rem] px-8 py-16 text-center">
            <MapPinned size={36} className="mx-auto text-brand-300" />
            <h2 className="mt-5 font-display text-2xl font-bold">No applications yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
              Walk a live ground plan, tap three stalls you love, and your
              booking request lands here.
            </p>
            <Link href="/#events" className={cn(btnPrimary, "mt-7")}>
              Explore events <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          mine.map((app) => <MyAppCard key={app.id} app={app} />)
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function MyAppCard({ app }) {
  const event = useEventById(app.eventId);
  const layout = useLayout(app.eventId);
  const { statuses } = useEventBoard(app.eventId);
  if (!event || !layout) return null;

  const allottedZone = app.allottedStallId
    ? stallZone(layout, app.allottedStallId)
    : null;

  return (
    <article className="surface overflow-hidden rounded-[2rem]">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-50/[0.08] px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: event.accent }}
          />
          <Link
            href={`/events/${event.id}`}
            className="truncate font-display font-bold transition-colors hover:text-brand-300"
          >
            {event.name}
          </Link>
          <span className="hidden items-center gap-1.5 text-xs text-sand-400 sm:flex">
            <CalendarDays size={12} />
            {dateRange(event.startDate, event.endDate)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tracking-wider text-cream-50/40">
            {app.id}
          </span>
          <StatusBadge status={app.status} />
        </div>
      </div>

      <div className="grid gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* left: business + preferences */}
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold">{app.businessName}</h3>
          <p className="text-xs text-sand-400">
            {app.vendorName} · {app.category}
          </p>

          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">
            Your stall preferences
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {app.preferences.map((pref, i) => {
              const isAllotted = app.allottedStallId === pref;
              const open = statuses[pref] === "available";
              return (
                <span
                  key={pref}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold tabular-nums",
                    isAllotted
                      ? "border-brand-400 bg-brand-400/15 text-brand-300"
                      : open
                        ? "border-mint-400/30 bg-mint-400/[0.07] text-mint-400"
                        : "border-cream-50/[0.08] bg-cream-50/[0.02] text-cream-50/30 line-through"
                  )}
                >
                  {ORDINALS[i]} · {pref}
                </span>
              );
            })}
          </div>

          {/* status panel */}
          {app.status === "pending" && (
            <p className="mt-5 rounded-xl border border-brand-400/25 bg-brand-400/[0.05] p-3.5 text-xs leading-relaxed text-cream-200/80">
              <Clock3 size={13} className="mr-1.5 inline text-brand-300" />
              In review with {event.organizer.name}. On approval, the{" "}
              <span className="font-semibold text-cream-50">
                highest preference marked green above
              </span>{" "}
              is allotted to you instantly.
            </p>
          )}

          {app.status === "approved" && allottedZone && (
            <div className="mt-5 rounded-xl border border-mint-400/25 bg-mint-400/[0.06] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-mint-400">
                <BadgeCheck size={16} /> Stall {app.allottedStallId} allotted
              </p>
              <p className="mt-1.5 text-xs text-cream-200/80">
                {allottedZone.name} · {allottedZone.tier} zone · allotment fee{" "}
                <span className="font-semibold text-cream-50">{inr(allottedZone.price)}</span>
              </p>
              <p className="mt-1 text-[11px] text-sand-500">
                The organizer will share a payment link on {app.email}. Pay within
                48 hours to lock the stall.
              </p>
            </div>
          )}

          {app.status === "rejected" && (
            <p className="mt-5 rounded-xl border border-rose-400/25 bg-rose-400/[0.05] p-3.5 text-xs leading-relaxed text-cream-200/75">
              Not selected for this edition — usually because a category filled
              up. Try an upcoming event; there&apos;s no fee for applying.
            </p>
          )}
        </div>

        {/* right: timeline or offer picker */}
        <div className="min-w-0">
          {app.status === "offer" ? (
            <OfferPicker app={app} />
          ) : (
            <Timeline status={app.status} allottedStallId={app.allottedStallId} />
          )}
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */

function Timeline({ status, allottedStallId }) {
  const steps = [
    { label: "Submitted", desc: "Application received", icon: Check, on: true },
    {
      label: "Organizer review",
      desc: status === "pending" ? "Happening now" : "Completed",
      icon: Clock3,
      on: status !== "pending",
      active: status === "pending",
    },
    {
      label: status === "approved" ? "Stall allotted" : "Allotment",
      desc: allottedStallId
        ? `You got ${allottedStallId}`
        : status === "rejected"
          ? "Not allotted"
          : "Pending approval",
      icon: BadgeCheck,
      on: status === "approved",
    },
  ];

  return (
    <div className="flex h-full flex-col justify-center rounded-2xl border border-cream-50/[0.08] bg-ink-900/50 p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">
        Progress
      </p>
      <ol className="mt-4 space-y-0">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex gap-3.5 pb-6 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className={cn(
                  "absolute left-[13px] top-7 h-full w-px",
                  steps[i + 1].on ? "bg-mint-400/50" : "bg-cream-50/10"
                )}
              />
            )}
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full border",
                s.on
                  ? "border-mint-400/50 bg-mint-400/15 text-mint-400"
                  : s.active
                    ? "animate-pulse-soft border-brand-400/50 bg-brand-400/10 text-brand-300"
                    : "border-cream-50/10 text-cream-50/25"
              )}
            >
              <s.icon size={13} strokeWidth={2.5} />
            </span>
            <div>
              <p
                className={cn(
                  "text-sm font-semibold",
                  s.on || s.active ? "text-cream-50" : "text-cream-50/35"
                )}
              >
                {s.label}
              </p>
              <p className="text-[11px] text-sand-500">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function OfferPicker({ app }) {
  const layout = useLayout(app.eventId);
  const { statuses } = useEventBoard(app.eventId);
  const { pickAlt } = useStore();
  const [browsing, setBrowsing] = useState(false);
  const [alt, setAlt] = useState(null);

  const onPick = useCallback((id) => setAlt((p) => (p === id ? null : id)), []);
  if (!layout) return null;
  const altZone = alt ? stallZone(layout, alt) : null;

  return (
    <div className="rounded-2xl border border-lilac-400/30 bg-lilac-400/[0.05] p-5">
      <p className="flex items-center gap-2 font-display text-sm font-bold text-lilac-400">
        <Compass size={15} /> All 3 preferences were taken
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-cream-200/75">
        Good news — the organizer approved your application. Pick any stall
        still open on the plan and it&apos;s yours.
      </p>

      {!browsing ? (
        <button
          type="button"
          onClick={() => setBrowsing(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-lilac-400 px-5 py-2.5 font-display text-xs font-bold text-ink-950 transition hover:brightness-110 active:scale-[0.97]"
        >
          Browse available stalls <ArrowRight size={13} />
        </button>
      ) : (
        <>
          <div className="mt-4">
            <StallMap
              layout={layout}
              statuses={statuses}
              selectedIds={alt ? [alt] : []}
              onPick={onPick}
              numbered={false}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-cream-50/80">
              {alt && altZone
                ? `${alt} · ${altZone.name} · ${inr(altZone.price)}`
                : "Tap any open stall on the plan"}
            </p>
            <button
              type="button"
              disabled={!alt}
              onClick={() => pickAlt(app.id, alt)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-400 px-5 py-2.5 font-display text-xs font-bold text-ink-950 transition enabled:hover:bg-brand-300 enabled:hover:shadow-glow enabled:active:scale-[0.97] disabled:opacity-40"
            >
              <Check size={13} strokeWidth={3} /> Confirm {alt || "stall"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
