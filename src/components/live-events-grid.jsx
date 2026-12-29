"use client";

import EventCard from "@/components/event-card";
import Reveal from "@/components/reveal";
import { useLayout, usePublicEvents } from "@/lib/store";

/** Store-driven grid: seeds render instantly; created/unpublished changes apply live. */
export default function LiveEventsGrid() {
  const events = usePublicEvents();
  return (
    <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {events.map((e, i) => (
        <Reveal key={e.id} delay={Math.min(i, 5) * 90} className="h-full">
          <CardForEvent event={e} />
        </Reveal>
      ))}
    </div>
  );
}

function CardForEvent({ event }) {
  const layout = useLayout(event.id);
  return <EventCard event={event} layout={layout} />;
}
