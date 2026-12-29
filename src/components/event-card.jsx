import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { compact, dateRange, inr } from "@/lib/utils";
import { eventStats, minPrice } from "@/lib/data";

/** Presentational event card — pass the resolved layout (seed or user-built). */
export default function EventCard({ event, layout }) {
  const { left, total } = eventStats(layout);
  return (
    <Link
      href={`/events/${event.id}`}
      className="surface group relative flex h-full flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-400/40 hover:shadow-[0_24px_60px_-24px_rgba(246,169,40,0.25)]"
    >
      <div className="relative h-52 overflow-hidden">
        <Image
          src={event.image}
          alt={event.name}
          fill
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/25 to-ink-950/10" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-cream-50/15 bg-ink-950/60 px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md">
          <CalendarDays size={12} className="text-brand-300" />
          {dateRange(event.startDate, event.endDate)}
        </span>
        <span
          className="absolute right-4 top-4 rounded-full px-3 py-1.5 text-[11px] font-bold text-ink-950"
          style={{ backgroundColor: event.accent }}
        >
          {event.category}
        </span>
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-cream-50/15 bg-ink-950/60 px-3 py-1.5 text-[11px] font-medium text-cream-50/80 backdrop-blur-md">
          <Users size={12} className="text-brand-300" />
          {compact(event.footfall)} expected
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold tracking-tight transition-colors group-hover:text-brand-300">
          {event.name}
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-sand-400">{event.tagline}</p>

        <div className="mb-5 mt-4 flex items-center gap-1.5 text-[13px] text-cream-50/70">
          <MapPin size={13} className="shrink-0 text-brand-400" />
          <span className="truncate">
            {event.venue}, {event.city}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-cream-50/[0.08] pt-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand-500">
              Stalls from
            </p>
            <p className="font-display text-lg font-bold text-cream-50">
              {inr(minPrice(layout))}
              <span className="text-xs font-medium text-sand-400"> /event</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-mint-400/30 bg-mint-400/10 px-3 py-1.5 text-[11px] font-semibold text-mint-400">
              {left}/{total} left
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full border border-cream-50/15 text-cream-50 transition-all duration-300 group-hover:border-brand-400 group-hover:bg-brand-400 group-hover:text-ink-950">
              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:rotate-45"
              />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
