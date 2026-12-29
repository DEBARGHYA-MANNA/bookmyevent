"use client";

import ApplyFlow from "@/components/apply-flow";
import NotFoundPanel from "@/components/not-found-panel";
import { useEventById, useLayout } from "@/lib/store";

/** Resolves seed + organizer-created events at runtime, then mounts the wizard. */
export default function ApplyEntry({ id }) {
  const event = useEventById(id);
  const layout = useLayout(id);

  if (!event || !layout) return <NotFoundPanel />;
  if (event.published === false)
    return (
      <NotFoundPanel
        title="Applications closed"
        desc="This event isn't accepting stall applications right now."
      />
    );

  return <ApplyFlow event={event} layout={layout} />;
}
