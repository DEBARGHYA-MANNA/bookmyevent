"use client";

import Link from "next/link";
import ApplyFlow from "@/components/apply-flow";
import NotFoundPanel from "@/components/not-found-panel";
import { useEventById, useLayout, useStore } from "@/lib/store";

/** Resolves seed + organizer-created events at runtime, then mounts the wizard.
 *  In live mode the wizard is gated to signed-in vendors (RBAC). */
export default function ApplyEntry({ id }) {
  const event = useEventById(id);
  const layout = useLayout(id);
  const { currentUser, apiLive, hydrated } = useStore();

  if (!event || !layout) return <NotFoundPanel />;
  if (event.published === false)
    return (
      <NotFoundPanel
        title="Applications closed"
        desc="This event isn't accepting stall applications right now."
      />
    );

  if (hydrated && apiLive && currentUser?.role !== "vendor") {
    return (
      <section className="mx-auto max-w-2xl px-6 pb-4 pt-28">
        <div className="surface rounded-[2rem] px-8 py-14 text-center">
          <h1 className="font-display text-2xl font-bold">Vendors only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            Sign in with a vendor account to apply for a stall at {event.name}.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(`/events/${id}/apply`)}`}
              className="rounded-full bg-brand-400 px-5 py-2.5 font-display text-[13px] font-semibold text-ink-950 transition hover:bg-brand-300"
            >
              Sign in as vendor
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-cream-50/15 px-5 py-2.5 font-display text-[13px] font-semibold text-sand-300 transition hover:border-brand-400/60 hover:text-brand-300"
            >
              Create vendor account
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return <ApplyFlow event={event} layout={layout} />;
}
