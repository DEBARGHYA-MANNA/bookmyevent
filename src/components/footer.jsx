import Link from "next/link";
import { Ticket } from "lucide-react";
import { SEED_EVENTS } from "@/lib/data";

const VENDOR_LINKS = [
  { href: "/#events", label: "Find an event" },
  { href: "/#how-it-works", label: "How allotment works" },
  { href: "/applications", label: "Track my applications" },
];

const ORGANIZER_LINKS = [
  { href: "/organizer", label: "Organizer console" },
  { href: "/organizer/events/new", label: "Design a ground map" },
  { href: "/admin", label: "Master admin" },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-cream-50/[0.07]">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 text-ink-950">
              <Ticket size={17} strokeWidth={2.5} />
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight">
              bookmyevent<span className="text-brand-400">.</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-sand-400">
            The stall-booking layer for Kolkata&apos;s events. Organizers draw the
            ground on a free canvas, vendors pick three favourite spots, and the
            best available one is allotted — just like movie seats.
          </p>
        </div>

        <FooterCol title="Events">
          {SEED_EVENTS.map((e) => (
            <FooterLink key={e.id} href={`/events/${e.id}`}>
              {e.name}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="For vendors">
          {VENDOR_LINKS.map((l) => (
            <FooterLink key={l.href + l.label} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="For organizers">
          {ORGANIZER_LINKS.map((l) => (
            <FooterLink key={l.href + l.label} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
        </FooterCol>
      </div>

      <div className="overflow-hidden px-6">
        <p className="text-outline select-none text-center font-display text-[13vw] font-bold leading-[0.85] tracking-tight">
          bookmyevent
        </p>
      </div>

      <div className="border-t border-cream-50/[0.07]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-sand-500 sm:flex-row">
          <span>© {new Date().getFullYear()} bookmyevent.</span>
          <span>Kolkata · Salt Lake · New Town · Howrah</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }) {
  return (
    <div>
      <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-sand-500">
        {title}
      </p>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }) {
  return (
    <li>
      <Link
        href={href}
        className="text-sm text-sand-400 transition-colors hover:text-brand-300"
      >
        {children}
      </Link>
    </li>
  );
}
