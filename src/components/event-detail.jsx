"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Beer,
  Bot,
  CalendarDays,
  Check,
  Clock3,
  CookingPot,
  Disc3,
  FerrisWheel,
  MapPin,
  Music,
  Presentation,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { minPrice } from "@/lib/data";
import { useEventBoard, useEventById } from "@/lib/store";
import { cn, compact, dateRange, inr } from "@/lib/utils";
import NotFoundPanel from "@/components/not-found-panel";
import Reveal from "@/components/reveal";
import { Eyebrow, ProgressBar, btnPrimary } from "@/components/ui";

const ATTRACTION_ICONS = {
  Music, Disc3, FerrisWheel, CookingPot, Beer, Sparkles,
  Presentation, Bot, Rocket, BatteryCharging,
};

export default function EventDetail({ id }) {
  const event = useEventById(id);
  const { stats } = useEventBoard(id);

  if (!event) return <NotFoundPanel />;
  if (event.published === false)
    return (
      <NotFoundPanel
        title="Event unpublished"
        desc="The organizer has taken this event offline for now. Check the explore page for what's live."
      />
    );

  const days =
    (new Date(event.endDate) - new Date(event.startDate)) / 86400000 + 1;

  return (
    <>
      {/* --------------------------- hero banner --------------------------- */}
      <section className="relative flex min-h-[64svh] items-end overflow-hidden pt-28">
        <Image
          src={event.image}
          alt={event.name}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950/60 via-ink-950/30 to-ink-950" />

        <div className="relative mx-auto w-full max-w-6xl px-6 pb-12">
          <Link
            href="/#events"
            className="animate-rise inline-flex items-center gap-2 text-sm font-medium text-cream-50/70 transition-colors hover:text-brand-300"
          >
            <ArrowLeft size={15} /> All events
          </Link>

          <div className="animate-rise mt-5" style={{ animationDelay: "80ms" }}>
            <span
              className="rounded-full px-3.5 py-1.5 text-xs font-bold text-ink-950"
              style={{ backgroundColor: event.accent }}
            >
              {event.category}
            </span>
            {event.featured && (
              <span className="ml-2 rounded-full border border-cream-50/20 bg-ink-950/60 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md">
                ★ Featured
              </span>
            )}
          </div>

          <h1
            className="animate-rise mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.6vw,4.2rem)] font-bold leading-[1.04] tracking-tight"
            style={{ animationDelay: "140ms" }}
          >
            {event.name}
          </h1>
          <p
            className="animate-rise mt-3 max-w-xl text-lg text-cream-200/85"
            style={{ animationDelay: "200ms" }}
          >
            {event.tagline}
          </p>

          <div
            className="animate-rise mt-7 flex flex-wrap items-center gap-2.5"
            style={{ animationDelay: "260ms" }}
          >
            <MetaChip icon={CalendarDays}>
              {dateRange(event.startDate, event.endDate)}
            </MetaChip>
            <MetaChip icon={Clock3}>{event.gatesOpen}</MetaChip>
            <MetaChip icon={MapPin}>
              {event.venue}, {event.city}
            </MetaChip>
            <MetaChip icon={Users}>{compact(event.footfall)} footfall</MetaChip>
          </div>
        </div>
      </section>

      {/* ------------------------------ body ------------------------------ */}
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pt-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <Reveal>
            <Eyebrow>About the event</Eyebrow>
            <p className="mt-4 max-w-2xl leading-relaxed text-cream-200/85">
              {event.about}
            </p>
          </Reveal>

          <Reveal delay={60}>
            <h2 className="mt-14 font-display text-2xl font-bold tracking-tight">
              Stages &amp; main attractions
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {(event.attractions || []).map((a, i) => {
              const Icon = ATTRACTION_ICONS[a.icon] || Sparkles;
              return (
                <Reveal key={a.name || i} delay={i * 80}>
                  <div className="surface h-full rounded-3xl p-5 transition-colors hover:border-lilac-400/30">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lilac-400/10 text-lilac-400">
                      <Icon size={20} strokeWidth={2.2} />
                    </span>
                    <h3 className="mt-4 font-display text-[15px] font-bold">{a.name}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-sand-400">
                      {a.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={60}>
            <div className="mt-14 flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                Stall zones &amp; pricing
              </h2>
              <span className="text-sm text-mint-400">
                {stats.left}/{stats.total} stalls open
              </span>
            </div>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {stats.zones.map((z, i) => (
              <Reveal key={z.id} delay={i * 70}>
                <div className="surface rounded-3xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-400/15 font-display text-sm font-bold text-brand-300">
                        {z.id}
                      </span>
                      <div>
                        <h3 className="font-display text-[15px] font-bold">{z.name}</h3>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sand-500">
                          {z.tier}
                        </p>
                      </div>
                    </div>
                    <p className="text-right font-display text-lg font-bold">
                      {inr(z.price)}
                      <span className="block text-[10px] font-medium uppercase tracking-wide text-sand-500">
                        per stall
                      </span>
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-sand-400">
                    <span>
                      {z.rows} × {z.cols} grid · {z.total} stalls
                    </span>
                    <span className={cn("font-semibold", z.left <= 4 ? "text-rose-400" : "text-mint-400")}>
                      {z.left} left
                    </span>
                  </div>
                  <ProgressBar
                    className="mt-2"
                    value={((z.total - z.left) / z.total) * 100}
                  />
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={80}>
            <h2 className="mt-14 font-display text-2xl font-bold tracking-tight">
              What vendors get
            </h2>
          </Reveal>
          <Reveal delay={120}>
            <ul className="surface mt-6 grid gap-x-8 gap-y-4 rounded-3xl p-6 sm:grid-cols-2">
              {(event.perks || []).map((p) => (
                <li key={p} className="flex items-start gap-3 text-sm text-cream-200/85">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint-400/15 text-mint-400">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={100}>
            <div className="surface mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-400/15 font-display text-lg font-bold text-brand-300">
                  {event.organizer.name[0]}
                </span>
                <div>
                  <p className="flex items-center gap-2 font-display font-bold">
                    {event.organizer.name}
                    <ShieldCheck size={15} className="text-mint-400" />
                  </p>
                  <p className="text-xs text-sand-400">
                    {event.organizer.eventsHosted} events hosted · verified organizer
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 rounded-full border border-cream-50/10 px-3.5 py-2 text-sm font-semibold">
                <Star size={14} className="fill-brand-400 text-brand-400" />
                {event.organizer.rating ?? "New"}
              </span>
            </div>
          </Reveal>
        </div>

        {/* ------------------------- sticky book card ------------------------- */}
        <aside>
          <div className="lg:sticky lg:top-24">
            <Reveal delay={100}>
              <div className="surface overflow-hidden rounded-3xl">
                <div className="border-b border-cream-50/[0.08] bg-brand-400/[0.06] px-6 py-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sand-400">
                    Stall fees from
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold">
                    {inr(minPrice(stats.zones.length ? { zones: stats.zones } : null))}
                    <span className="text-sm font-medium text-sand-400">
                      {" "}/ {days} days
                    </span>
                  </p>
                </div>
                <div className="space-y-4 px-6 py-6 text-sm">
                  <SideRow icon={CalendarDays} label="Dates">
                    {dateRange(event.startDate, event.endDate)}
                  </SideRow>
                  <SideRow icon={Clock3} label="Gates">
                    {event.gatesOpen}
                  </SideRow>
                  <SideRow icon={MapPin} label="Venue">
                    {event.venue}, {event.address}
                  </SideRow>
                  <SideRow icon={Users} label="Expected footfall">
                    {compact(event.footfall)} visitors
                  </SideRow>

                  <div className="rounded-2xl border border-mint-400/25 bg-mint-400/[0.07] p-4">
                    <p className="text-xs font-semibold text-mint-400">
                      {stats.left} of {stats.total} stalls still open
                    </p>
                    <ProgressBar
                      className="mt-2.5"
                      value={(stats.bookedCount / Math.max(1, stats.total)) * 100}
                      barClassName="from-mint-500 to-mint-400"
                    />
                  </div>

                  <Link href={`/events/${event.id}/apply`} className={cn(btnPrimary, "w-full")}>
                    Apply for a stall <ArrowRight size={16} />
                  </Link>
                  <p className="text-center text-xs leading-relaxed text-sand-500">
                    Pick 3 preferences on the ground plan — best available is
                    allotted on approval. Want multiple stalls? You can apply
                    more than once, even for the same event.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </aside>
      </section>
    </>
  );
}

function MetaChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-cream-50/15 bg-ink-950/55 px-3.5 py-2 text-[13px] font-medium backdrop-blur-md">
      <Icon size={14} className="text-brand-300" />
      {children}
    </span>
  );
}

function SideRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream-50/[0.05] text-brand-300">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">
          {label}
        </p>
        <p className="mt-0.5 font-medium text-cream-50/90">{children}</p>
      </div>
    </div>
  );
}
