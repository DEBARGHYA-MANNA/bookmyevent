"use client";

import Link from "next/link";
import { memo, useMemo } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  IndianRupee,
  Layers,
  Store,
  X,
} from "lucide-react";
import StallMap from "@/components/stall-map";
import NotFoundPanel from "@/components/not-found-panel";
import { useEventBoard, useEventById, useStore } from "@/lib/store";
import { stallZone } from "@/lib/data";
import { ORDINALS, cn, dateRange, fmtDate, inr } from "@/lib/utils";
import { ProgressBar, StatusBadge } from "@/components/ui";

const ORDER = { pending: 0, offer: 1, approved: 2, rejected: 3 };

export default function OrganizerEvent({ id }) {
  const event = useEventById(id);
  const { layout, statuses, stats, apps } = useEventBoard(id);
  const { currentUser, apiLive, hydrated } = useStore();

  const sorted = useMemo(
    () =>
      [...apps].sort(
        (a, b) =>
          ORDER[a.status] - ORDER[b.status] ||
          a.submittedAt.localeCompare(b.submittedAt)
      ),
    [apps]
  );

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, offer: 0, rejected: 0 };
    for (const a of apps) c[a.status]++;
    return c;
  }, [apps]);

  if (!event || !layout) return <NotFoundPanel />;

  // Live mode RBAC gates (the API enforces ownership server-side as well).
  if (hydrated && apiLive && currentUser?.role !== "organizer" && currentUser?.role !== "admin") {
    return (
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-28 sm:px-6">
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <h1 className="font-display text-2xl font-bold">Organizers only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            Sign in with the organizer account that owns this event.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(`/organizer/events/${id}`)}`}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand-400 px-5 py-2.5 font-display text-[13px] font-semibold text-ink-950 transition hover:bg-brand-300"
          >
            Sign in
          </Link>
        </div>
      </section>
    );
  }
  if (
    hydrated &&
    apiLive &&
    currentUser?.role === "organizer" &&
    event.organizerId !== currentUser.organizerId
  ) {
    return (
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-28 sm:px-6">
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <h1 className="font-display text-2xl font-bold">Not your event</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            This event belongs to another organizer.
          </p>
          <Link
            href="/organizer"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand-400 px-5 py-2.5 font-display text-[13px] font-semibold text-ink-950 transition hover:bg-brand-300"
          >
            Back to your console
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-28 sm:px-6">
      <Link
        href="/organizer"
        className="inline-flex items-center gap-2 text-sm font-medium text-cream-50/70 transition-colors hover:text-brand-300"
      >
        <ArrowLeft size={15} /> Organizer console
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-sand-400">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={13} className="text-brand-400/80" />
              {dateRange(event.startDate, event.endDate)}
            </span>
            <span>{event.venue}, {event.city}</span>
          </p>
        </div>
        <Link
          href={`/events/${event.id}`}
          className="text-sm font-semibold text-brand-300 transition-colors hover:text-brand-400"
        >
          View public page ↗
        </Link>
      </div>

      {/* stat strip */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Pending" value={counts.pending} hot />
        <Stat label="Approved" value={counts.approved} />
        <Stat label="Offers open" value={counts.offer} />
        <div className="surface rounded-2xl p-4">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sand-500">
            <Layers size={12} className="text-brand-400" /> Occupancy
          </span>
          <p className="mt-2 font-display text-xl font-bold tabular-nums">
            {stats.bookedCount}
            <span className="text-sm font-medium text-sand-500">/{stats.total}</span>
          </p>
          <ProgressBar className="mt-2" value={(stats.bookedCount / stats.total) * 100} />
        </div>
        <Stat icon={IndianRupee} label="Stall revenue" value={inr(stats.revenue)} />
      </div>

      {/* live map */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Live ground plan</h2>
          <span className="flex items-center gap-1.5 text-xs text-sand-400">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-mint-400" />
            updates as you approve
          </span>
        </div>
        <StallMap layout={layout} statuses={statuses} interactive={false} />
      </div>

      {/* applications */}
      <div className="mt-10">
        <h2 className="font-display text-lg font-bold">
          Applications{" "}
          <span className="text-sm font-medium text-sand-500">({apps.length})</span>
        </h2>
        <div className="mt-4 space-y-3">
          {sorted.length === 0 && (
            <p className="surface rounded-3xl p-8 text-center text-sm text-sand-400">
              No applications yet for this event.
            </p>
          )}
          {sorted.map((app) => (
            <ApplicationRow key={app.id} app={app} statuses={statuses} layout={layout} />
          ))}
        </div>
      </div>
    </section>
  );
}

const Stat = memo(function Stat({ icon: Icon = Store, label, value, hot }) {
  return (
    <div className={cn("surface rounded-2xl p-4", hot && value > 0 && "border-brand-400/35 bg-brand-400/[0.05]")}>
      <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sand-500">
        <Icon size={12} className="text-brand-400" /> {label}
      </span>
      <p className="mt-2 font-display text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
});

const ApplicationRow = memo(function ApplicationRow({ app, statuses, layout }) {
  const { approve, reject } = useStore();

  // What an "Approve" click would allot right now.
  const expected = useMemo(
    () =>
      app.status === "pending"
        ? app.preferences.find((id) => statuses[id] === "available") || null
        : null,
    [app, statuses]
  );

  const allottedZone = app.allottedStallId
    ? stallZone(layout, app.allottedStallId)
    : null;

  return (
    <article
      className={cn(
        "surface grid gap-5 rounded-3xl p-5 transition-colors lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto] lg:items-center",
        app.status === "rejected" && "opacity-60"
      )}
    >
      {/* vendor */}
      <div className="flex min-w-0 items-start gap-3.5">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl font-display text-base font-bold text-ink-950"
          style={{ backgroundColor: "var(--color-brand-400)" }}
        >
          {app.businessName[0]}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-display font-bold">{app.businessName}</h3>
          <p className="text-xs text-sand-400">
            {app.vendorName} · {app.category}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-cream-50/40">
            {app.email} · {app.phone}
          </p>
          {app.note && (
            <p className="mt-1.5 line-clamp-2 text-[11px] italic leading-relaxed text-sand-500">
              “{app.note}”
            </p>
          )}
        </div>
      </div>

      {/* preferences */}
      <div className="min-w-0">
        <div className="flex flex-wrap gap-1.5">
          {app.preferences.map((pref, i) => {
            const isAllotted = app.allottedStallId === pref;
            const open = statuses[pref] === "available";
            return (
              <span
                key={pref}
                title={`${ORDINALS[i]} choice · ${open ? "open" : "taken"}`}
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
        <p className="mt-2 text-[11px] text-sand-500">
          Applied {fmtDate(app.submittedAt)}
          {app.setup ? ` · ${app.setup}` : ""}
        </p>
      </div>

      {/* actions / outcome */}
      <div className="flex flex-row items-center gap-2.5 lg:w-56 lg:flex-col lg:items-stretch">
        {app.status === "pending" && (
          <>
            <p
              className={cn(
                "rounded-xl border px-3 py-2 text-[11px] font-semibold lg:text-center",
                expected
                  ? "border-mint-400/25 bg-mint-400/[0.06] text-mint-400"
                  : "border-lilac-400/30 bg-lilac-400/[0.06] text-lilac-400"
              )}
            >
              {expected
                ? `Approve → allots ${expected} (${inr(stallZone(layout, expected)?.price || 0)})`
                : "All 3 taken → opens an offer"}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => approve(app.id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-400 px-4 py-2.5 font-display text-xs font-bold text-ink-950 transition hover:bg-brand-300 hover:shadow-glow active:scale-[0.97]"
              >
                <Check size={13} strokeWidth={3} /> Approve
              </button>
              <button
                type="button"
                onClick={() => reject(app.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-cream-50/15 px-4 py-2.5 font-display text-xs font-semibold text-cream-50/70 transition hover:border-rose-400/50 hover:text-rose-400 active:scale-[0.97]"
              >
                <X size={13} /> Reject
              </button>
            </div>
          </>
        )}

        {app.status === "approved" && allottedZone && (
          <div className="w-full rounded-xl border border-mint-400/25 bg-mint-400/[0.06] px-3.5 py-2.5 text-center">
            <StatusBadge status="approved" />
            <p className="mt-1.5 text-xs font-semibold text-cream-50">
              Allotted {app.allottedStallId} · {allottedZone.name}
            </p>
            <p className="text-[11px] text-sand-400">{inr(allottedZone.price)} fee due</p>
          </div>
        )}

        {app.status === "offer" && (
          <div className="w-full rounded-xl border border-lilac-400/30 bg-lilac-400/[0.06] px-3.5 py-2.5 text-center">
            <StatusBadge status="offer" />
            <p className="mt-1.5 text-[11px] leading-relaxed text-sand-400">
              All preferences taken — vendor is picking from open stalls.
            </p>
          </div>
        )}

        {app.status === "rejected" && (
          <div className="w-full text-center">
            <StatusBadge status="rejected" />
          </div>
        )}
      </div>
    </article>
  );
});
