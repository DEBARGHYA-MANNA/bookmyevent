# bookmyevent — Documentation

> A BookMyShow-style stall-booking platform for live events in **Kolkata**.
> Organizers design their event ground on a free-form canvas; vendors pick
> **three preferred stalls** like movie seats and get auto-allotted the best
> available one on approval.

This is the documentation index. Start here, then dive deeper:

| Document | What's inside |
| --- | --- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Folder structure, rendering strategy, state management, performance decisions |
| [`DATA_MODEL.md`](./DATA_MODEL.md) | Every JSON file & object shape, the allotment algorithm, layout coordinate system |
| [`API.md`](./API.md) | **The live backend** — MongoDB + Mongoose REST API, all endpoints, allotment internals |
| [`BACKEND_PROMPT.md`](./BACKEND_PROMPT.md) | Alternative: prompt to generate a standalone Node + Express + MongoDB service |

---

## 1. What this project is

A Next.js App Router application (JavaScript, Tailwind CSS v4) with **two
interchangeable data layers** behind one store (`src/lib/store.jsx`):

1. **Live API (used whenever the database is up)** — a complete
   **MongoDB + Mongoose** backend implemented as Next.js route handlers under
   `src/app/api/`. Auth, events, the ground-map builder, applications,
   race-safe stall allotment and admin moderation are all implemented. The
   frontend boots from `GET /api/bootstrap` and syncs every action to its
   endpoint — see [`API.md`](./API.md) §7.
2. **Demo fallback** — if the API/DB is unreachable (no `MONGODB_URI`, or the
   DB is not seeded yet), the same UI quietly falls back to the JSON fixtures
   in `src/data/` + `localStorage`, so the product stays explorable with zero
   infrastructure and a fresh deploy is never blank.

The API ships in the same deployment as the frontend — no second server
process and no CORS. Copy `.env.example` to `.env`, set `MONGODB_URI`
(MongoDB Atlas on Vercel), run `npm run seed`, and the UI goes live.

### Three panels, one platform

| Panel | Route | Who uses it |
| --- | --- | --- |
| **Vendor / public** | `/`, `/events/[id]`, `/events/[id]/apply`, `/applications` | Stall vendors browsing events and applying |
| **Organizer studio** | `/organizer`, `/organizer/register`, `/organizer/events/new`, `/organizer/events/[id]` | Event companies listing events and reviewing applications |
| **Master admin** | `/admin` | Platform owner: settings, organizer verification, event publishing |

### The core loop

```
Organizer designs ground map  →  publishes event
        ↓
Vendor opens the ground plan  →  taps 3 stalls (1st / 2nd / 3rd choice)  →  applies
        ↓
Organizer clicks "Approve"
        ↓
┌─ a preference is still free →  highest-ranked free stall is ALLOTTED
└─ all three are taken        →  application becomes an OFFER
                                  → vendor picks any remaining open stall
```

A vendor may apply **multiple times** — to different events *and* to the same
event — so one business can run several stalls. An organizer may create
**unlimited events**, each with its own ground map.

---

## 2. Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | **Next.js 16** (App Router) | Static prerendering wherever possible |
| Language | **JavaScript (JSX) only** | No `.ts` / `.tsx` source files anywhere |
| Styling | **Tailwind CSS v4** | Theme tokens in `src/app/globals.css` via `@theme` |
| Icons | `lucide-react` | Tree-shaken per-icon imports |
| Fonts | `next/font` (Space Grotesk + Inter) | Self-hosted, zero layout shift |
| State | React `useReducer` + Context (`src/lib/store.jsx`) | Boots from `/api/bootstrap`; demo fallback uses `localStorage` |
| Data | MongoDB via Mongoose (`/api/*` route handlers) | JSON fixtures in `src/data/` seed the DB + power the fallback |

> **No TypeScript.** The repo is pure JavaScript (JSX): zero `.ts`/`.tsx`
> files, no `tsconfig.json`, and no `typescript`/`@types/*` dependencies.
> `jsconfig.json` provides the `@/*` alias. All static images live in
> `public/images/` and are served at `/images/...`.

---

## 3. Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Other scripts:

```bash
npm run build        # production build
npm run start        # serve the production build
npm run lint         # eslint
npm run seed         # load the Kolkata dataset into MongoDB (server must be running)
```

### Running the API

Set `MONGODB_URI` in `.env`, start the app, then seed:

```bash
node scripts/seed.mjs
curl localhost:3000/api/health      # { ok: true, db: "up" }
curl localhost:3000/api/bootstrap   # settings + events + live availability
```

Demo logins: `admin@bookmyevent.in / Admin@123`,
`hello@addaevents.in / Organizer@123`, `vendor@demo.in / Vendor@123`
(also one-click fill buttons on `/login`).

**RBAC:** three roles — `vendor`, `organizer`, `admin` — enforced server-side
from the permission matrix in `src/lib/permissions.js` /
`src/lib/server/rbac.js`, with Argon2id password hashing, httpOnly session
cookies, auth rate-limiting and CSRF origin checks. Sign up at `/register`
(vendor/organizer only; admins are seeded), sign in at `/login`. In live
mode the admin/organizer/vendor panels are role-gated; details in
[`API.md`](./API.md) §3.

### Demo tips

* Every panel has a **"Reset demo data"** button that clears `localStorage`
  and restores the JSON seed state.
* Seeded to showcase both allotment paths:
  * `BME-3101` (Telebhaja Tales → *Hooghly Beats*) has its 1st and 2nd choices
    already taken — approving it demonstrates the **3rd-preference fallback**.
  * `BME-3105` (Momorangi → *Eco Eats*) has **all three** preferences taken —
    approving it opens the **offer flow** on `/applications`.

---

## 4. Route map

| Route | Rendering | Description |
| --- | --- | --- |
| `/` | Static | Hero, live event grid, how-allotment-works, CTA |
| `/events/[id]` | SSG (3 seeds) + runtime resolve | Event detail, attractions, zone pricing, sticky apply card |
| `/events/[id]/apply` | SSG (3 seeds) + runtime resolve | 3-step vendor wizard with the seat-style stall picker |
| `/applications` | Static | Vendor desk: status timelines, allotments, offer picker |
| `/organizer` | Static | Organizer console: identity switcher, multi-event boards |
| `/organizer/register` | Static | Organizer sign-up |
| `/organizer/events/new` | Static | 4-step event builder with the ground-map canvas |
| `/organizer/events/[id]` | SSG (3 seeds) + runtime resolve | Application review board + live ground plan |
| `/admin` | Static | Master admin: settings, organizers, events |
| `/api/**` | Dynamic | 23 MongoDB-backed REST endpoints — see [`API.md`](./API.md) |

Pages that depend on user-created records are **client components wrapped by a
statically prerendered route shell** — seeds ship as HTML for instant first
paint, while events created in the browser still resolve at runtime.

---

## 5. Seeded Kolkata events

| Event | Venue | Dates (2026) | Organizer |
| --- | --- | --- | --- |
| Hooghly Beats Music Fest | Nicco Park Open Arena, Salt Lake | 20–22 Mar | Adda Events Collective |
| Eco Eats Food Carnival | Eco Park Gate 1, New Town | 3–5 Apr | Adda Events Collective |
| Banglar Tech Utsav | Science City Grounds, EM Bypass | 8–10 May | Bengal Tech Forum |

---

## 6. Where to change things

| I want to… | Edit |
| --- | --- |
| Add/modify an event | `src/data/events.json` (+ matching key in `layouts.json`) |
| Change a ground plan | `src/data/layouts.json` |
| Change platform defaults (fees, categories, banner) | `src/data/settings.json` |
| Add ground templates / Kolkata locations | `src/data/builder.json` |
| Change colors, fonts, animations | `@theme` block in `src/app/globals.css` |
| Change allotment rules (UI demo) | `allocate()` in `src/lib/data.js` + `approve` case in `src/lib/store.jsx` |
| Change allotment rules (API) | `src/lib/server/allotment.js` |
| Add/modify an endpoint | `src/app/api/**/route.js` |
| Change a Mongoose schema | `src/models/*.model.js` |
| Point the UI at the API | Replace dispatches in `src/lib/store.jsx` — mapping in `API.md` §7 |
