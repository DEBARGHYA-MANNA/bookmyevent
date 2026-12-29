"use client";

import { useMemo } from "react";
import { SEED_LAYOUTS, eventStats } from "@/lib/data";
import { usePublicEvents, useStore } from "@/lib/store";

/** Hero counters that stay honest as organizers publish new events. */
export default function HeroStats() {
  const events = usePublicEvents();
  const { layouts, overrides } = useStore();

  const totals = useMemo(
    () =>
      events.reduce(
        (acc, e) => {
          const layout = layouts[e.id] || SEED_LAYOUTS[e.id];
          if (!layout) return acc;
          const s = eventStats(layout, { booked: overrides[e.id] });
          acc.stalls += s.total;
          acc.left += s.left;
          return acc;
        },
        { stalls: 0, left: 0 }
      ),
    [events, layouts, overrides]
  );

  const items = [
    { k: `${events.length}`, v: "live events" },
    { k: `${totals.stalls}`, v: "stalls mapped" },
    { k: `${totals.left}`, v: "still available" },
  ];

  return (
    <dl className="grid max-w-lg grid-cols-3 gap-6 border-t border-cream-50/15 pt-6">
      {items.map((s) => (
        <div key={s.v}>
          <dt className="text-xs uppercase tracking-[0.16em] text-sand-400">{s.v}</dt>
          <dd className="font-display text-2xl font-bold tabular-nums text-cream-50 sm:text-3xl">
            {s.k}
          </dd>
        </div>
      ))}
    </dl>
  );
}
