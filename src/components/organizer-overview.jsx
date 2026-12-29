"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ClipboardList,
  IndianRupee,
  MapPlus,
  RotateCcw,
  ShieldCheck,
  Store,
  TriangleAlert,
  UserPen,
} from "lucide-react";
import { SEED_LAYOUTS, eventStats } from "@/lib/data";
import { useCurrentOrganizer, useStore } from "@/lib/store";
import { cn, dateRange, inr } from "@/lib/utils";
import { ProgressBar, btnGhost, btnPrimary } from "@/components/ui";

export default function OrganizerOverview() {
  const {
    organizers,
    currentOrganizerId,
    setCurrentOrganizer,
    events,
    layouts,
    overrides,
    applications,
    hydrated,
    apiLive,
    currentUser,
    reset,
  } = useStore();
  const current = useCurrentOrganizer();

  const boards = useMemo(
    () =>
      events
        .filter((e) => e.organizerId === currentOrganizerId)
        .map((event) => {
          const layout = layouts[event.id] || SEED_LAYOUTS[event.id];
          const stats = eventStats(layout, { booked: overrides[event.id] });
          const apps = applications.filter((a) => a.eventId === event.id);
          return {
            event,
            stats,
            pending: apps.filter((a) => a.status === "pending").length,
            offers: apps.filter((a) => a.status === "offer").length,
            total: apps.length,
          };
        })
        .sort((a, b) => a.event.startDate.localeCompare(b.event.startDate)),
    [events, currentOrganizerId, layouts, overrides, applications]
  );

  const totals = useMemo(
    () => ({
      pending: boards.reduce((a, b) => a + b.pending, 0),
      allotted: boards.reduce((a, b) => a + b.stats.bookedCount, 0),
      revenue: boards.reduce((a, b) => a + b.stats.revenue, 0),
    }),
    [boards]
  );

  // Live mode RBAC gates (server-side checks remain the authority).
  if (hydrated && apiLive && currentUser?.role !== "organizer") {
    return (
      <section className="mx-auto max-w-6xl px-6 pt-28">
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <Building2 size={32} className="mx-auto text-brand-300" />
          <h1 className="mt-5 font-display text-2xl font-bold">Organizers only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            Sign in with an organizer account to open your console.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/login?next=/organizer" className={cn(btnPrimary, "px-5 py-2.5 text-[13px]")}>
              Sign in <ArrowRight size={14} />
            </Link>
            <Link href="/register" className={cn(btnGhost, "px-5 py-2.5 text-[13px]")}>
              Create organizer account
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (hydrated && apiLive && currentUser?.role === "organizer" && !currentUser.organizerId) {
    return (
      <section className="mx-auto max-w-6xl px-6 pt-28">
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <Building2 size={32} className="mx-auto text-brand-300" />
          <h1 className="mt-5 font-display text-2xl font-bold">Finish setting up</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            Your organizer account exists, but no organization profile yet —
            register one to start publishing events.
          </p>
          <Link href="/organizer/register" className={cn(btnPrimary, "mt-7 px-5 py-2.5 text-[13px]")}>
            Register your organization <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 pt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-400">
            <span className="h-px w-6 bg-brand-400/60" />
            Organizer console
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {current ? current.name : "Your events"}
          </h1>
          <p className="mt-2 max-w-lg text-sm text-sand-400">
            Create events with the free ground-map canvas, then review vendor
            applications — approving one auto-allots the best open preference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {apiLive ? (
            <span className="flex items-center gap-2 rounded-full border border-cream-50/12 bg-ink-900 py-2 pl-3.5 pr-3.5 text-xs">
              <Building2 size={13} className="text-brand-300" />
              <span className="text-sand-500">Organizer</span>
              <span className="font-semibold text-cream-50">{current?.name || "—"}</span>
            </span>
          ) : (
            <label className="flex items-center gap-2 rounded-full border border-cream-50/12 bg-ink-900 py-2 pl-3.5 pr-2 text-xs">
              <Building2 size={13} className="text-brand-300" />
              <span className="text-sand-500">Acting as</span>
              <select
                value={currentOrganizerId}
                onChange={(e) => setCurrentOrganizer(e.target.value)}
                className="appearance-none bg-transparent font-semibold text-cream-50 outline-none"
              >
                {organizers.map((o) => (
                  <option key={o.id} value={o.id} className="bg-ink-900">
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Link href="/organizer/register" className={cn(btnGhost, "px-4 py-2.5 text-xs")}>
            <UserPen size={14} /> Register organizer
          </Link>
          <Link href="/organizer/events/new" className={cn(btnPrimary, "px-4 py-2.5 text-xs")}>
            <MapPlus size={14} /> New event
          </Link>
          {hydrated && (
            <button
              type="button"
              onClick={reset}
              title="Reset all demo data"
              className="grid h-9 w-9 place-items-center rounded-full border border-cream-50/15 text-sand-400 transition hover:border-rose-400/40 hover:text-rose-400"
            >
              <RotateCcw size={14} />
            </button>
          )}
        </div>
      </div>

      {current?.status === "suspended" && (
        <p className="mt-6 flex items-center gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-400/[0.07] px-5 py-3.5 text-sm text-rose-400">
          <TriangleAlert size={16} />
          This organizer is suspended by the master admin — its events are hidden
          from the public explore page.
        </p>
      )}

      {/* stat cards */}
      <div className="mt-9 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Store} label="My events" value={boards.length} />
        <StatCard icon={ClipboardList} label="Pending reviews" value={totals.pending} accent />
        <StatCard icon={ShieldCheck} label="Stalls allotted" value={totals.allotted} />
        <StatCard icon={IndianRupee} label="Projected stall revenue" value={inr(totals.revenue)} />
      </div>

      {/* event boards */}
      <div className="mt-10 space-y-4">
        {boards.length === 0 && (
          <div className="surface rounded-[2.5rem] px-8 py-16 text-center">
            <MapPlus size={36} className="mx-auto text-brand-300" />
            <h2 className="mt-5 font-display text-2xl font-bold">
              No events under {current?.name || "this organizer"} yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
              Sketch your ground with drag-and-drop blocks, or start from a
              preloaded Kolkata ground template.
            </p>
            <Link href="/organizer/events/new" className={cn(btnPrimary, "mt-7")}>
              Create your first event <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {boards.map(({ event, stats, pending, offers, total }) => (
          <Link
            key={event.id}
            href={`/organizer/events/${event.id}`}
            className="surface group grid gap-5 rounded-3xl p-4 transition-all duration-300 hover:border-brand-400/40 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center sm:p-5"
          >
            <div className="relative h-24 overflow-hidden rounded-2xl sm:h-[72px]">
              <Image
                src={event.image}
                alt={event.name}
                fill
                sizes="120px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg font-bold tracking-tight transition-colors group-hover:text-brand-300">
                  {event.name}
                </h2>
                {event.published === false && (
                  <span className="rounded-full border border-cream-50/20 px-2.5 py-1 text-[10px] font-semibold text-sand-400">
                    Draft
                  </span>
                )}
                {pending > 0 ? (
                  <span className="rounded-full bg-brand-400 px-2.5 py-1 text-[10px] font-bold text-ink-950">
                    {pending} new
                  </span>
                ) : (
                  <span className="rounded-full border border-cream-50/15 px-2.5 py-1 text-[10px] font-semibold text-sand-400">
                    All clear
                  </span>
                )}
                {offers > 0 && (
                  <span className="rounded-full border border-lilac-400/40 bg-lilac-400/10 px-2.5 py-1 text-[10px] font-semibold text-lilac-400">
                    {offers} offer{offers > 1 ? "s" : ""} open
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sand-400">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={12} className="text-brand-400/70" />
                  {dateRange(event.startDate, event.endDate)}
                </span>
                <span>{event.city}</span>
                <span>{total} applications</span>
              </p>
              <div className="mt-3 flex items-center gap-3">
                <ProgressBar
                  className="w-40"
                  value={(stats.bookedCount / Math.max(1, stats.total)) * 100}
                />
                <span className="text-xs tabular-nums text-sand-400">
                  {stats.bookedCount}/{stats.total} allotted · {inr(stats.revenue)}
                </span>
              </div>
            </div>

            <span className="hidden items-center gap-2 rounded-full border border-cream-50/15 px-5 py-2.5 font-display text-[13px] font-semibold transition-all group-hover:border-brand-400 group-hover:bg-brand-400 group-hover:text-ink-950 sm:inline-flex">
              Review <ArrowRight size={15} />
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-sand-500">
        Demo data is seeded from JSON and persisted in your browser only.
      </p>
    </section>
  );
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className={cn("surface rounded-3xl p-5", accent && "border-brand-400/30 bg-brand-400/[0.05]")}>
      <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sand-500">
        <Icon size={14} className="text-brand-400" />
        {label}
      </span>
      <p className="mt-2.5 font-display text-2xl font-bold tabular-nums sm:text-[28px]">{value}</p>
    </div>
  );
}
