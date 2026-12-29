"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, Ticket, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/", label: "Explore" },
  { href: "/applications", label: "My bookings" },
  { href: "/organizer", label: "Organizer" },
  { href: "/admin", label: "Admin" },
];

const ROLE_LABELS = { admin: "Admin", organizer: "Organizer", vendor: "Vendor" };

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { currentUser, logout, apiLive } = useStore();

  // Role-separated navigation: in live mode each role only sees its own
  // area (anonymous visitors just get Explore + Sign in). Demo fallback
  // (no DB) keeps the full demo menu.
  const links = !apiLive
    ? LINKS
    : [
        { href: "/", label: "Explore" },
        ...(currentUser?.role === "vendor"
          ? [{ href: "/applications", label: "My bookings" }]
          : []),
        ...(currentUser?.role === "organizer"
          ? [{ href: "/organizer", label: "Organizer" }]
          : []),
        ...(currentUser?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
      ];

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-cream-50/10 bg-ink-950/75 pl-4 pr-2 backdrop-blur-xl">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2.5"
          aria-label="bookmyevent home"
        >
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 text-ink-950 shadow-glow">
            <Ticket size={17} strokeWidth={2.5} />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight">
            bookmyevent
            <span className="text-brand-400">.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive(l.href)
                  ? "text-cream-50"
                  : "text-sand-400 hover:text-cream-50"
              )}
            >
              {l.label}
              {isActive(l.href) && (
                <span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-transparent via-brand-400 to-transparent" />
              )}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-cream-50/12 bg-ink-900 px-3.5 py-2 text-xs font-medium text-sand-300 lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                {currentUser.name} · {ROLE_LABELS[currentUser.role] || currentUser.role}
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="hidden items-center gap-1.5 rounded-full border border-cream-50/15 px-4 py-2 text-[13px] font-medium text-sand-300 transition hover:border-rose-400/40 hover:text-rose-300 md:inline-flex"
              >
                <LogOut size={14} /> Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full border border-cream-50/15 px-4 py-2 text-[13px] font-medium text-sand-300 transition hover:border-brand-400/60 hover:text-brand-300 md:inline-flex"
            >
              Sign in
            </Link>
          )}
          <Link
            href="/#events"
            className="hidden items-center gap-2 rounded-full bg-brand-400 px-5 py-2.5 font-display text-[13px] font-semibold text-ink-950 transition-all hover:bg-brand-300 hover:shadow-glow active:scale-[0.97] md:inline-flex"
          >
            Book a stall
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="grid h-10 w-10 place-items-center rounded-full border border-cream-50/10 text-cream-50 transition hover:bg-cream-50/5 md:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="mx-auto mt-2 max-w-6xl rounded-3xl border border-cream-50/10 bg-ink-950/95 p-3 backdrop-blur-xl md:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={cn(
                "block rounded-2xl px-4 py-3 font-display text-base font-semibold",
                isActive(l.href) ? "bg-cream-50/5 text-brand-300" : "text-cream-50"
              )}
            >
              {l.label}
            </Link>
          ))}
          {currentUser ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-left font-display text-base font-semibold text-cream-50"
            >
              <LogOut size={17} /> Sign out ({currentUser.name})
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="block rounded-2xl px-4 py-3 font-display text-base font-semibold text-brand-300"
            >
              Sign in
            </Link>
          )}
          <Link
            href="/#events"
            onClick={() => setOpen(false)}
            className="mt-1 block rounded-2xl bg-brand-400 px-4 py-3 text-center font-display text-base font-semibold text-ink-950"
          >
            Book a stall
          </Link>
        </div>
      )}
    </header>
  );
}
