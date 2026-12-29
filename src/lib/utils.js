/** Tiny className joiner — keeps templates readable. */
export function cn(...parts) {
  return parts.filter(Boolean).join(" ");
}

const inrFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const inr = (n) => `₹${inrFmt.format(n)}`;

export const compact = (n) =>
  n >= 1000 ? `${Math.round(n / 1000)}K+` : `${n}`;

const dayMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** "20 – 22 Feb 2026" */
export function dateRange(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const sameMonth = s.getMonth() === e.getMonth();
  const left = sameMonth ? `${s.getDate()}` : dayMonth.format(s);
  return `${left} – ${dayMonth.format(e)} ${e.getFullYear()}`;
}

export const fmtDate = (d) => fullDate.format(new Date(d));

export const ORDINALS = ["1st", "2nd", "3rd"];

export const APP_STATUS = {
  pending: { label: "Under review", tone: "amber" },
  approved: { label: "Approved", tone: "mint" },
  rejected: { label: "Rejected", tone: "rose" },
  offer: { label: "Offer open", tone: "lilac" },
};

export function appId() {
  return `BME-${String(Date.now()).slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
}
