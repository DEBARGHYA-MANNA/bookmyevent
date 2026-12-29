"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, Lock, Mail, Phone, Store, UserRound } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const inputCls =
  "w-full rounded-xl border border-cream-50/[0.12] bg-ink-900 px-4 py-2.5 text-sm text-cream-50 outline-none transition placeholder:text-cream-50/30 focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/15";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@bookmyevent.in", password: "Admin@123" },
  { label: "Organizer", email: "hello@addaevents.in", password: "Organizer@123" },
  { label: "Vendor", email: "vendor@demo.in", password: "Vendor@123" },
];

/** Shared sign-in / registration form. Role is chosen at sign-up (vendor or
 *  organizer — admin accounts are seeded by the platform, never self-made). */
export default function AuthForm({ mode = "login" }) {
  const router = useRouter();
  const { login, register } = useStore();
  const [role, setRole] = useState("vendor");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  const safeNext = () => {
    try {
      const next = new URLSearchParams(window.location.search).get("next");
      return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
    } catch {
      return null;
    }
  };

  const finish = (user) => {
    const dest =
      safeNext() ||
      (user.role === "admin"
        ? "/admin"
        : user.role === "organizer"
          ? isRegister
            ? "/organizer/register"
            : "/organizer"
          : "/");
    router.push(dest);
    router.refresh();
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (isRegister) {
      if (name.trim().length < 2) return setError("Please enter your name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email.");
      if (password.length < 10) return setError("Password must be at least 10 characters.");
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
        return setError("Password needs at least one letter and one number.");
    }
    setBusy(true);
    try {
      const user = isRegister
        ? await register({ role, name: name.trim(), email: email.trim(), password, phone: phone.trim() })
        : await login(email.trim(), password);
      finish(user);
    } catch (err) {
      setError(err?.message || "Something went wrong — please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface rounded-[2rem] p-7 sm:p-9">
      <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-brand-400">
        {isRegister ? "Create account" : "Welcome back"}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
        {isRegister ? "Join bookmyevent" : "Sign in"}
      </h1>
      <p className="mt-2 text-sm text-sand-400">
        {isRegister
          ? "Vendors apply for stalls; organizers publish events and review applications."
          : "Access your vendor desk, organizer console or the admin control room."}
      </p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        {isRegister && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "vendor", label: "I'm a vendor", icon: Store },
                { value: "organizer", label: "I'm an organizer", icon: Building2 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRole(opt.value)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition",
                    role === opt.value
                      ? "border-brand-400/70 bg-brand-400/10 text-brand-300"
                      : "border-cream-50/12 bg-ink-900 text-sand-400 hover:text-cream-50"
                  )}
                >
                  <opt.icon size={16} /> {opt.label}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-sand-400">Full name</span>
              <span className="relative block">
                <UserRound size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-500" />
                <input className={cn(inputCls, "pl-10")} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </span>
            </label>
          </>
        )}

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-sand-400">Email</span>
          <span className="relative block">
            <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-500" />
            <input type="email" className={cn(inputCls, "pl-10")} placeholder="you@example.in" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </span>
        </label>

        {isRegister && (
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-sand-400">Phone (optional)</span>
            <span className="relative block">
              <Phone size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-500" />
              <input inputMode="tel" className={cn(inputCls, "pl-10")} placeholder="98XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            </span>
          </label>
        )}

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-sand-400">Password</span>
          <span className="relative block">
            <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-500" />
            <input
              type="password"
              className={cn(inputCls, "pl-10")}
              placeholder={isRegister ? "10+ characters, letter + number" : "Your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
            />
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-4 py-2.5 text-sm text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-brand-400 px-5 py-3 font-display text-sm font-semibold text-ink-950 transition hover:bg-brand-300 disabled:opacity-60"
        >
          {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
        </button>
      </form>

      {!isRegister && (
        <div className="mt-6 rounded-xl border border-cream-50/[0.08] bg-ink-900/70 p-4">
          <p className="text-xs font-medium text-sand-400">Try a demo account:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                  setError("");
                }}
                className="rounded-full border border-cream-50/15 px-3 py-1.5 text-xs text-sand-300 transition hover:border-brand-400/60 hover:text-brand-300"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-sand-400">
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-brand-300 hover:text-brand-400">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to bookmyevent?{" "}
            <Link href="/register" className="font-medium text-brand-300 hover:text-brand-400">
              Create an account
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
