"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2 } from "lucide-react";
import { LOCATIONS, uid } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { btnGhost, btnPrimary } from "@/components/ui";

const inputCls =
  "w-full rounded-xl border border-cream-50/[0.12] bg-ink-900 px-4 py-3 text-sm text-cream-50 outline-none transition placeholder:text-cream-50/30 focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/15";

export default function OrganizerRegister() {
  const { settings, registerOrganizer, currentUser, apiLive } = useStore();
  const [form, setForm] = useState({
    name: "",
    contact: "",
    email: "",
    phone: "",
    city: "Kolkata",
    about: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);

  const set = useCallback(
    (key) => (e) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((er) => ({ ...er, [key]: undefined }));
    },
    []
  );

  const submit = useCallback(() => {
    const er = {};
    if (form.name.trim().length < 3) er.name = "Organization name is required";
    if (!form.contact.trim()) er.contact = "Contact person is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = "Enter a valid email";
    if (form.phone.replace(/\D/g, "").length < 10) er.phone = "Enter a 10-digit phone";
    if (
      !currentUser &&
      (form.password.length < 10 ||
        !/[A-Za-z]/.test(form.password) ||
        !/\d/.test(form.password))
    )
      er.password = "Set a password of 10+ characters (letter + number)";
    setErrors(er);
    if (Object.keys(er).length) return;

    const organizer = {
      id: uid("org"),
      name: form.name.trim(),
      contact: form.contact.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      city: form.city.trim() || "Kolkata",
      about: form.about.trim(),
      rating: null,
      eventsHosted: 0,
      joinedAt: new Date().toISOString().slice(0, 10),
      password: form.password || undefined,
      verified: !!settings.autoVerifyOrganizers,
      status: "active",
    };
    registerOrganizer(organizer);
    setDone(organizer);
  }, [form, registerOrganizer, settings.autoVerifyOrganizers, currentUser]);

  if (!settings.allowOrganizerSignup) {
    return (
      <Shell>
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <Building2 size={32} className="mx-auto text-sand-400" />
          <h1 className="mt-5 font-display text-2xl font-bold">Sign-ups are paused</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            The master admin has temporarily closed new organizer registrations.
            Write to {settings.supportEmail} to get onboarded manually.
          </p>
        </div>
      </Shell>
    );
  }

  if (apiLive && currentUser?.role === "organizer" && currentUser.organizerId) {
    return (
      <Shell>
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <Building2 size={32} className="mx-auto text-brand-300" />
          <h1 className="mt-5 font-display text-2xl font-bold">Organization already registered</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            You&apos;re signed in as an organizer with a profile — head to your
            console to manage events.
          </p>
          <Link href="/organizer" className={cn(btnPrimary, "mt-7")}>
            Open console <ArrowRight size={15} />
          </Link>
        </div>
      </Shell>
    );
  }

  if (apiLive && currentUser && currentUser.role !== "organizer") {
    return (
      <Shell>
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <Building2 size={32} className="mx-auto text-sand-400" />
          <h1 className="mt-5 font-display text-2xl font-bold">Organizer accounts only</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-sand-400">
            You&apos;re signed in as a {currentUser.role}. Sign in with an
            organizer account — or create one — to register an organization.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={btnPrimary}>
              Create organizer account <ArrowRight size={15} />
            </Link>
            <Link href="/login?next=/organizer/register" className={btnGhost}>
              Sign in
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell>
        <div className="surface mx-auto max-w-xl rounded-[2rem] px-8 py-14 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mint-400/15 text-mint-400">
            <BadgeCheck size={28} />
          </span>
          <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">
            Welcome aboard, {done.name}
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sand-400">
            Your organizer profile is{" "}
            {done.verified ? "verified and live" : "submitted for verification"}.
            The console is now acting as this organization — design your first
            ground map whenever you&apos;re ready.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/organizer/events/new" className={btnPrimary}>
              Create your first event <ArrowRight size={15} />
            </Link>
            <Link href="/organizer" className={btnGhost}>
              Open console
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="surface rounded-[2rem] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-400/15 text-brand-300">
              <Building2 size={20} />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold">Register your organization</h1>
              <p className="text-xs text-sand-400">
                One account, unlimited events and ground maps.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <Field label="Organization name" error={errors.name} className="sm:col-span-2">
              <input className={inputCls} placeholder="e.g. Adda Events Collective" value={form.name} onChange={set("name")} />
            </Field>
            <Field label="Contact person" error={errors.contact}>
              <input className={inputCls} placeholder="Full name" value={form.contact} onChange={set("contact")} />
            </Field>
            <Field label="City / area">
              <input className={inputCls} list="bme-locations" placeholder="Kolkata" value={form.city} onChange={set("city")} />
              <datalist id="bme-locations">
                {LOCATIONS.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </Field>
            <Field label="Work email" error={errors.email}>
              <input type="email" className={inputCls} placeholder="you@company.in" value={form.email} onChange={set("email")} />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <input inputMode="tel" className={inputCls} placeholder="98XXXXXXXX" value={form.phone} onChange={set("phone")} />
            </Field>
            {!currentUser && (
              <Field label="Account password" error={errors.password} hint="for your organizer login" className="sm:col-span-2">
                <input type="password" className={inputCls} placeholder="10+ characters, letter + number" value={form.password} onChange={set("password")} autoComplete="new-password" />
              </Field>
            )}
            <Field label="About the team" hint="optional" className="sm:col-span-2">
              <textarea rows={3} className={cn(inputCls, "resize-none")} placeholder="What kind of events do you run?" value={form.about} onChange={set("about")} />
            </Field>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] leading-relaxed text-sand-500">
              Free to register · {settings.commissionPct}% platform fee applies only
              on allotted stall payments · {settings.gstPct}% GST extra.
            </p>
            <button type="button" onClick={submit} className={btnPrimary}>
              Create organizer account <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-4 pt-28">
      <Link
        href="/organizer"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-cream-50/70 transition-colors hover:text-brand-300"
      >
        <ArrowLeft size={15} /> Organizer console
      </Link>
      {children}
    </section>
  );
}

function Field({ label, hint, error, className, children }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between text-xs font-semibold text-cream-50/70">
        {label}
        {hint && <span className="font-normal text-cream-50/30">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-[11px] font-medium text-rose-400">{error}</span>}
    </label>
  );
}
