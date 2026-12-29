import Link from "next/link";
import { Compass } from "lucide-react";
import { btnPrimary } from "@/components/ui";

export default function NotFoundPanel({
  title = "Event not found",
  desc = "This event may have been unpublished, or the link is stale. Live events are always listed on the explore page.",
}) {
  return (
    <section className="mx-auto max-w-2xl px-6 pt-40 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-400/10 text-brand-300">
        <Compass size={26} />
      </span>
      <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sand-400">{desc}</p>
      <Link href="/#events" className={`${btnPrimary} mt-8`}>
        Back to live events
      </Link>
    </section>
  );
}
