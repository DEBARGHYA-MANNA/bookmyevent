"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  IndianRupee,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShieldOff,
  Star,
} from "lucide-react";
import { SEED_LAYOUTS, eventStats } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn, dateRange, fmtDate, inr } from "@/lib/utils";
import { ProgressBar } from "@/components/ui";

const inputCls =
  "w-full rounded-xl border border-cream-50/[0.12] bg-ink-900 px-4 py-2.5 text-sm text-cream-50 outline-none transition placeholder:text-cream-50/30 focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/15";

export default function AdminPanel() {
  const {
    settings,
    organizers,
    events,
    layouts,
    overrides,
    applications,
    hydrated,
    apiLive,
    currentUser,
    reset,
    toggleOrganizer,
    toggleVerifyOrganizer,
    toggleEventPublished,
    toggleEventFeatured,
  } = useStore();

  const GMV = useMemo(
    () =>
      events.reduce((acc, e) => {
        const layout = layouts[e.id] || SEED_LAYOUTS[e.id];
        return acc + eventStats(layout, { booked: overrides[e.id] }).revenue;
      }, 0),
    [events, layouts, overrides]
  );

  const publishedCount = events.filter((e) => e.published !== false).length;

  // Live mode RBAC gate (server-side /api/admin/* is the real authority).
  if (hydrated && apiLive && currentUser?.role !== "admin") {
    return (
      <section className="mx-auto max-w-6xl px-6 pb-4 pt-28">
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <ShieldOff size={32} className="mx-auto text-rose-400" />
          <h1 className="mt-5 font-display text-2xl font-bold">Admins only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            The platform control room is restricted to the master admin account.
          </p>
          <Link
            href="/login?next=/admin"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand-400 px-5 py-2.5 font-display text-[13px] font-semibold text-ink-950 transition hover:bg-brand-300"
          >
            Sign in as admin
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 pb-4 pt-28">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-400">
            <span className="h-px w-6 bg-brand-400/60" />
            Master admin
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Platform control room
          </h1>
          <p className="mt-2 max-w-lg text-sm text-sand-400">
            Site-wide settings, organizer verification and event publishing —
            changes reflect across the whole demo instantly.
          </p>
        </div>
        {hydrated && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full border border-cream-50/15 px-4 py-2 text-xs font-semibold text-sand-400 transition hover:border-rose-400/40 hover:text-rose-400"
          >
            <RotateCcw size={13} /> Reset demo data
          </button>
        )}
      </div>

      {/* platform stats */}
      <div className="mt-9 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Building2} label="Organizers" value={organizers.length} />
        <StatCard icon={CalendarDays} label="Live events" value={`${publishedCount}/${events.length}`} />
        <StatCard icon={ClipboardList} label="Applications" value={applications.length} />
        <StatCard
          icon={IndianRupee}
          label="Stall GMV"
          value={inr(GMV)}
          sub={`${inr(Math.round((GMV * settings.commissionPct) / 100))} platform fee @ ${settings.commissionPct}%`}
        />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* ------------------------- site settings ------------------------- */}
        <SettingsCard key={JSON.stringify(settings)} settings={settings} />

        {/* ------------------------- organizers ---------------------------- */}
        <div className="surface rounded-3xl p-6">
          <h2 className="flex items-center gap-2.5 font-display text-lg font-bold">
            <Building2 size={17} className="text-brand-300" /> Organizers
          </h2>
          <p className="mt-1 text-xs text-sand-500">
            Suspend an organizer to hide all their events from the explore page.
          </p>
          <div className="mt-5 space-y-3">
            {organizers.map((o) => {
              const owned = events.filter((e) => e.organizerId === o.id).length;
              const active = o.status === "active";
              return (
                <div
                  key={o.id}
                  className={cn(
                    "rounded-2xl border border-cream-50/[0.08] bg-cream-50/[0.02] p-4",
                    !active && "opacity-60"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-display font-bold">
                        <span className="truncate">{o.name}</span>
                        {o.verified && <ShieldCheck size={14} className="shrink-0 text-mint-400" />}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-sand-400">
                        {o.contact} · {o.city} · joined {fmtDate(o.joinedAt)}
                      </p>
                      <p className="mt-1 text-[11px] text-sand-500">
                        {owned} event{owned === 1 ? "" : "s"} · rating {o.rating ?? "New"}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                        active ? "bg-mint-400/15 text-mint-400" : "bg-rose-400/15 text-rose-400"
                      )}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleVerifyOrganizer(o.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cream-50/15 px-3.5 py-1.5 text-[11px] font-semibold text-cream-50/70 transition hover:border-mint-400/40 hover:text-mint-400"
                    >
                      {o.verified ? <ShieldOff size={12} /> : <ShieldCheck size={12} />}
                      {o.verified ? "Unverify" : "Verify"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleOrganizer(o.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition",
                        active
                          ? "border-cream-50/15 text-cream-50/70 hover:border-rose-400/50 hover:text-rose-400"
                          : "border-rose-400/40 text-rose-400 hover:border-mint-400/50 hover:text-mint-400"
                      )}
                    >
                      {active ? "Suspend" : "Reinstate"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* --------------------------- events --------------------------- */}
      <div className="surface mt-6 rounded-3xl p-6">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-bold">
          <CalendarDays size={17} className="text-brand-300" /> Events
        </h2>
        <p className="mt-1 text-xs text-sand-500">
          Featured events lead the explore grid; unpublished ones go invisible to vendors.
        </p>
        <div className="mt-5 space-y-3">
          {events.map((e) => {
            const layout = layouts[e.id] || SEED_LAYOUTS[e.id];
            const stats = eventStats(layout, { booked: overrides[e.id] });
            const apps = applications.filter((a) => a.eventId === e.id).length;
            const org = organizers.find((o) => o.id === e.organizerId);
            const live = e.published !== false;
            return (
              <div
                key={e.id}
                className={cn(
                  "grid gap-4 rounded-2xl border border-cream-50/[0.08] bg-cream-50/[0.02] p-4 sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:items-center",
                  !live && "opacity-55"
                )}
              >
                <div className="relative h-14 w-16 overflow-hidden rounded-xl">
                  <Image src={e.image} alt={e.name} fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-display text-[15px] font-bold">
                    <span className="truncate">{e.name}</span>
                    {e.featured && <Star size={13} className="shrink-0 fill-brand-400 text-brand-400" />}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-sand-400">
                    {org?.name || "—"} · {e.city} · {dateRange(e.startDate, e.endDate)} · {apps} applications
                  </p>
                  <div className="mt-2 flex items-center gap-2.5">
                    <ProgressBar className="w-28" value={(stats.bookedCount / Math.max(1, stats.total)) * 100} />
                    <span className="text-[11px] tabular-nums text-sand-500">
                      {stats.bookedCount}/{stats.total} stalls · {inr(stats.revenue)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ToggleChip
                    on={!!e.featured}
                    onClick={() => toggleEventFeatured(e.id)}
                    title="Feature on explore"
                  >
                    <Star size={12} /> {e.featured ? "Featured" : "Feature"}
                  </ToggleChip>
                  <ToggleChip
                    on={live}
                    onClick={() => toggleEventPublished(e.id)}
                    title="Toggle public visibility"
                  >
                    {live ? <Eye size={12} /> : <EyeOff size={12} />} {live ? "Live" : "Draft"}
                  </ToggleChip>
                  <Link
                    href={`/organizer/events/${e.id}`}
                    className="rounded-full border border-cream-50/15 px-3.5 py-1.5 text-[11px] font-semibold text-cream-50/70 transition hover:border-brand-400/50 hover:text-brand-300"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- settings ----------------------------- */

function SettingsCard({ settings }) {
  const { saveSettings } = useStore();
  const [draft, setDraft] = useState(() => ({
    ...settings,
    categoriesCsv: settings.categories.join(", "),
  }));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2200);
    return () => clearTimeout(t);
  }, [saved]);

  const set = (key) => (e) =>
    setDraft((d) => ({ ...d, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = () => {
    saveSettings({
      siteName: draft.siteName.trim() || "bookmyevent",
      tagline: draft.tagline,
      supportEmail: draft.supportEmail.trim(),
      supportPhone: draft.supportPhone.trim(),
      commissionPct: Math.min(30, Math.max(0, Number(draft.commissionPct) || 0)),
      gstPct: Math.min(28, Math.max(0, Number(draft.gstPct) || 0)),
      categories: draft.categoriesCsv.split(",").map((c) => c.trim()).filter(Boolean),
      announcement: { enabled: !!draft.announcement?.enabled, text: String(draft.announcement?.text || "") },
      allowOrganizerSignup: !!draft.allowOrganizerSignup,
      autoVerifyOrganizers: !!draft.autoVerifyOrganizers,
      maintenanceMode: !!draft.maintenanceMode,
    });
    setSaved(true);
  };

  return (
    <div className="surface rounded-3xl p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-bold">
          <Settings2 size={17} className="text-brand-300" /> Site settings
        </h2>
        {settings.maintenanceMode && (
          <span className="rounded-full bg-rose-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-400">
            Maintenance on
          </span>
        )}
      </div>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        <Field label="Site name" className="sm:col-span-2">
          <input className={inputCls} value={draft.siteName} onChange={set("siteName")} />
        </Field>
        <Field label="Support email">
          <input className={inputCls} value={draft.supportEmail} onChange={set("supportEmail")} />
        </Field>
        <Field label="Support phone">
          <input className={inputCls} value={draft.supportPhone} onChange={set("supportPhone")} />
        </Field>
        <Field label="Platform fee %">
          <input type="number" min="0" max="30" className={inputCls} value={draft.commissionPct} onChange={set("commissionPct")} />
        </Field>
        <Field label="GST %">
          <input type="number" min="0" max="28" className={inputCls} value={draft.gstPct} onChange={set("gstPct")} />
        </Field>
        <Field label="Event categories (comma separated)" className="sm:col-span-2">
          <input className={inputCls} value={draft.categoriesCsv} onChange={set("categoriesCsv")} />
        </Field>
      </div>

      <div className="mt-5 space-y-3 rounded-2xl border border-cream-50/[0.08] p-4">
        <SwitchRow
          label="Announcement bar"
          desc="Shows the floating banner under the navbar"
          on={!!draft.announcement?.enabled}
          onClick={() => setDraft((d) => ({ ...d, announcement: { ...d.announcement, enabled: !d.announcement?.enabled } }))}
        />
        {draft.announcement?.enabled && (
          <input
            className={inputCls}
            value={draft.announcement.text}
            onChange={(e) => setDraft((d) => ({ ...d, announcement: { ...d.announcement, text: e.target.value } }))}
            placeholder="Announcement text"
          />
        )}
        <SwitchRow
          label="Organizer sign-ups"
          desc="Allow new organizers to register"
          on={!!draft.allowOrganizerSignup}
          onClick={() => setDraft((d) => ({ ...d, allowOrganizerSignup: !d.allowOrganizerSignup }))}
        />
        <SwitchRow
          label="Auto-verify organizers"
          desc="Skip manual KYC review on registration"
          on={!!draft.autoVerifyOrganizers}
          onClick={() => setDraft((d) => ({ ...d, autoVerifyOrganizers: !d.autoVerifyOrganizers }))}
        />
        <SwitchRow
          label="Maintenance mode"
          desc="Flagged on the admin header (demo)"
          on={!!draft.maintenanceMode}
          onClick={() => setDraft((d) => ({ ...d, maintenanceMode: !d.maintenanceMode }))}
        />
      </div>

      <button
        type="button"
        onClick={save}
        className={cn(
          "mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-display text-sm font-semibold transition-all active:scale-[0.98]",
          saved
            ? "bg-mint-400 text-ink-950"
            : "bg-brand-400 text-ink-950 hover:bg-brand-300 hover:shadow-glow"
        )}
      >
        {saved ? (
          <>
            <Check size={15} strokeWidth={3} /> Saved — live across the site
          </>
        ) : (
          "Save settings"
        )}
      </button>
    </div>
  );
}

/* --------------------------- small pieces --------------------------- */

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="surface rounded-3xl p-5">
      <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sand-500">
        <Icon size={14} className="text-brand-400" />
        {label}
      </span>
      <p className="mt-2.5 font-display text-2xl font-bold tabular-nums sm:text-[28px]">{value}</p>
      {sub && <p className="mt-1 text-[11px] text-sand-500">{sub}</p>}
    </div>
  );
}

function Field({ label, className, children }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-semibold text-cream-50/70">{label}</span>
      {children}
    </label>
  );
}

function SwitchRow({ label, desc, on, onClick }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-[11px] text-sand-500">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onClick}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          on ? "bg-brand-400" : "bg-cream-50/15"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full transition-all",
            on ? "left-[22px] bg-ink-950" : "left-0.5 bg-cream-50/70"
          )}
        />
      </button>
    </div>
  );
}

function ToggleChip({ on, onClick, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition",
        on
          ? "border-brand-400/40 bg-brand-400/10 text-brand-300"
          : "border-cream-50/15 text-cream-50/60 hover:border-brand-400/40 hover:text-brand-300"
      )}
    >
      {children}
    </button>
  );
}
