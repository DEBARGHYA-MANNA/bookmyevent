import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  MapPinned,
  Sparkles,
  Ticket,
} from "lucide-react";
import { SEED_EVENTS, eventStats, getSeedLayout } from "@/lib/data";
import HeroStats from "@/components/hero-stats";
import LiveEventsGrid from "@/components/live-events-grid";
import Reveal from "@/components/reveal";
import { Eyebrow, SectionHeading, btnGhost, btnPrimary } from "@/components/ui";

const STEPS = [
  {
    icon: MapPinned,
    step: "01",
    title: "Pick three favourite stalls",
    desc: "Browse the live ground plan — stages, gates, attractions and all — and tap up to three stalls in order of preference, exactly like booking movie seats. Need more? Apply again, same event or any other.",
  },
  {
    icon: ClipboardList,
    step: "02",
    title: "Submit your application",
    desc: "Tell the organizer about your business, setup and power needs. Your three choices travel with the application — no back-and-forth calls.",
  },
  {
    icon: BadgeCheck,
    step: "03",
    title: "Get allotted automatically",
    desc: "The moment the organizer approves, your highest-ranked stall that's still free is allotted. All three gone? You get to pick from what remains.",
  },
];

export default function HomePage() {
  const totals = SEED_EVENTS.reduce(
    (acc, e) => {
      const s = eventStats(getSeedLayout(e.id));
      acc.stalls += s.total;
      acc.left += s.left;
      return acc;
    },
    { stalls: 0, left: 0 }
  );

  return (
    <>
      {/* ------------------------------ hero ------------------------------ */}
      <section className="relative flex min-h-[94svh] items-center overflow-hidden pb-20 pt-32">
        <Image
          src="/images/hero.jpg"
          alt="Aerial view of a festival ground at night"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/55 to-ink-950" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950/80 via-transparent to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-6">
          <div style={{ animationDelay: "60ms" }} className="animate-rise">
            <Eyebrow>The stall-booking layer for live events</Eyebrow>
          </div>

          <h1
            style={{ animationDelay: "140ms" }}
            className="animate-rise mt-5 max-w-3xl font-display text-[clamp(2.7rem,6.4vw,4.9rem)] font-bold leading-[1.02] tracking-tight"
          >
            Claim your spot on the{" "}
            <span className="bg-gradient-to-r from-brand-300 via-brand-400 to-brand-600 bg-clip-text text-transparent">
              event ground
            </span>
            .
          </h1>

          <p
            style={{ animationDelay: "220ms" }}
            className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-cream-200/85"
          >
            Organizers list their ground — stages, gates, stall zones. Vendors
            pick three favourite spots, apply in minutes, and the best
            available stall is allotted on approval. No phone calls. No chaos.
          </p>

          <div
            style={{ animationDelay: "300ms" }}
            className="animate-rise mt-9 flex flex-wrap items-center gap-3"
          >
            <Link href="/#events" className={btnPrimary}>
              Explore live events <ArrowDown size={16} />
            </Link>
            <Link href="/organizer" className={btnGhost}>
              Organizer console <ArrowRight size={16} />
            </Link>
          </div>

          <div style={{ animationDelay: "380ms" }} className="animate-rise mt-14">
            <HeroStats />
          </div>
        </div>
      </section>

      {/* ---------------------------- marquee ------------------------------ */}
      <div className="overflow-hidden border-y border-cream-50/[0.08] bg-ink-900/40 py-4">
        <div className="flex w-max animate-marquee items-center gap-8">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8" aria-hidden={dup === 1}>
              {[
                "Riverside concerts",
                "Eco Park food runs",
                "Sector V expos",
                "Salt Lake",
                "New Town",
                "EM Bypass",
                "Howrah",
                "Rajarhat melas",
              ].map((w) => (
                <span
                  key={w}
                  className="flex items-center gap-8 whitespace-nowrap font-display text-sm font-semibold uppercase tracking-[0.24em] text-sand-500"
                >
                  {w}
                  <Sparkles size={13} className="text-brand-400/70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ----------------------------- events ------------------------------ */}
      <section id="events" className="mx-auto max-w-6xl scroll-mt-24 px-6 pt-24">
        <Reveal>
          <SectionHeading
            eyebrow="Now allotting"
            title="Live events accepting vendors"
            desc="Every ground plan is mapped stall-by-stall. Pick your event, walk the virtual ground, lock three preferences."
          />
        </Reveal>
        <LiveEventsGrid />
      </section>

      {/* -------------------------- how it works --------------------------- */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-24 px-6 pt-28">
        <Reveal>
          <SectionHeading
            eyebrow="How allotment works"
            title="Three preferences. One fair queue."
            desc="Built like multiplex seat selection, tuned for event grounds — so the scramble for the stall next to the main stage is finally civilised."
          />
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.step} delay={i * 100}>
              <div className="surface group relative h-full overflow-hidden rounded-3xl p-6 transition-colors hover:border-brand-400/30">
                <span className="text-outline absolute -right-2 -top-4 select-none font-display text-7xl font-bold">
                  {s.step}
                </span>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-400/15 text-brand-300 transition-colors group-hover:bg-brand-400 group-hover:text-ink-950">
                  <s.icon size={22} strokeWidth={2.2} />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-sand-400">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={140}>
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-3xl border border-dashed border-brand-400/30 bg-brand-400/[0.05] p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Ticket size={20} className="mt-0.5 shrink-0 text-brand-300" />
              <p className="max-w-2xl text-sm leading-relaxed text-cream-200/85">
                <span className="font-semibold text-cream-50">Running an event?</span>{" "}
                Open the organizer console to review vendor applications across all
                three events — approving an application auto-allots the best available
                preference in real time.
              </p>
            </div>
            <Link href="/organizer" className={btnGhost}>
              Open console <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ------------------------------ CTA -------------------------------- */}
      <section className="mx-auto max-w-6xl px-6 pt-28">
        <Reveal>
          <div className="surface relative overflow-hidden rounded-[2.5rem] px-8 py-16 text-center sm:px-16">
            <div className="absolute inset-0 bg-[radial-gradient(600px_240px_at_50%_0%,rgba(246,169,40,0.14),transparent_70%)]" />
            <div className="relative">
              <Eyebrow className="justify-center">
                <span className="h-px w-6 bg-brand-400/60" />
                Stall season is open
                <span className="h-px w-6 bg-brand-400/60" />
              </Eyebrow>
              <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-5xl">
                The stall next to the main stage won&apos;t wait.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sand-400">
                {totals.left} of {totals.stalls} stalls are still open across{" "}
                {SEED_EVENTS.length} events. Pick yours before someone else does.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/#events" className={btnPrimary}>
                  Book a stall <ArrowRight size={16} />
                </Link>
                <Link href="/applications" className={btnGhost}>
                  Track my applications
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
