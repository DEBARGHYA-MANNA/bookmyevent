"use client";

import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import { useStore } from "@/lib/store";

/** Floating announcement chip driven by master-admin settings. */
export default function AnnouncementBar() {
  const { settings } = useStore();
  const [dismissed, setDismissed] = useState(false);

  if (!settings.announcement?.enabled || !settings.announcement?.text || dismissed)
    return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[76px] z-40 flex justify-center px-4">
      <p className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-brand-400/30 bg-ink-950/85 py-2 pl-4 pr-2 text-xs font-medium text-cream-200/90 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
        <Megaphone size={13} className="shrink-0 text-brand-300" />
        <span className="truncate">{settings.announcement.text}</span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-cream-50/50 transition hover:bg-cream-50/10 hover:text-cream-50"
        >
          <X size={12} />
        </button>
      </p>
    </div>
  );
}
