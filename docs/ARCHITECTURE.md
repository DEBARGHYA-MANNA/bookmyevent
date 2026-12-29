# Architecture

## 1. Folder structure

```
bookmyevent/
├── docs/                          # ← you are here
│   ├── README.md
│   ├── ARCHITECTURE.md
│   ├── DATA_MODEL.md
│   └── BACKEND_PROMPT.md
├── public/images/                 # hero, category art, satellite demo tile
├── src/
│   ├── app/                       # App Router (routes only — thin shells)
│   │   ├── layout.jsx             # fonts, StoreProvider, navbar/footer chrome
│   │   ├── page.jsx               # landing page
│   │   ├── globals.css            # Tailwind v4 theme + shared utilities
│   │   ├── admin/page.jsx
│   │   ├── applications/page.jsx
│   │   ├── api/health/route.js
│   │   ├── events/[id]/page.jsx
│   │   ├── events/[id]/apply/page.jsx
│   │   └── organizer/
│   │       ├── page.jsx
│   │       ├── register/page.jsx
│   │       └── events/
│   │           ├── new/page.jsx
│   │           └── [id]/page.jsx
│   ├── components/                # all UI lives here
│   │   ├── navbar.jsx  footer.jsx  announcement-bar.jsx
│   │   ├── ui.jsx                 # buttons, badges, headings, progress bar
│   │   ├── reveal.jsx             # IntersectionObserver scroll reveal
│   │   ├── not-found-panel.jsx
│   │   ├── hero-stats.jsx  live-events-grid.jsx  event-card.jsx
│   │   ├── event-detail.jsx
│   │   ├── apply-entry.jsx  apply-flow.jsx        # vendor wizard
│   │   ├── my-applications.jsx                    # vendor desk + offer picker
│   │   ├── stall-map.jsx                          # seat-style ground renderer
│   │   ├── ground-editor.jsx                      # drag & drop canvas builder
│   │   ├── event-builder.jsx                      # 4-step create-event flow
│   │   ├── organizer-overview.jsx  organizer-event.jsx  organizer-register.jsx
│   │   └── admin-panel.jsx
│   ├── data/                      # JSON seed "database"
│   │   ├── events.json  layouts.json  applications.json
│   │   └── organizers.json  settings.json  builder.json
│   ├── lib/
│   │   ├── data.js                # pure selectors & geometry helpers
│   │   ├── store.jsx              # reducer + context + memoized selectors
│   │   ├── utils.js               # cn(), inr(), date formatting, constants
│   │   └── server/                # ── BACKEND (Node runtime only) ──
│   │       ├── mongoose.js        # cached connection + withTransaction()
│   │       ├── api.js             # ApiError, response envelope, handler()
│   │       ├── auth.js            # bcrypt + JWT, requireUser/requireRole
│   │       ├── stalls.js          # stall derivation, availability, layout validation
│   │       ├── allotment.js       # race-safe ranked allotment  ← core rule
│   │       ├── serialize.js       # Mongo docs → frontend-shaped DTOs
│   │       └── seed.js            # fixtures → MongoDB
│   ├── models/                    # Mongoose schemas (6 collections)
│   └── app/api/                   # 23 REST route handlers
├── public/
│   └── images/                    # hero, event photos, ground-map demo
├── jsconfig.json                  # @/* path alias (pure JavaScript — no tsconfig)
└── next.config.mjs
```

**Rule of thumb:** `app/` files stay tiny (metadata + `generateStaticParams` +
render one component). All real UI lives in `components/`, all logic in `lib/`.

---

## 2. Rendering strategy

Everything that *can* be static **is** static — the goal was the lowest possible
time-to-first-byte and no layout shift.

| Technique | Where | Why |
| --- | --- | --- |
| Static prerender | every page | HTML served instantly from the edge/CDN |
| `generateStaticParams` | `events/[id]`, `events/[id]/apply`, `organizer/events/[id]` | The 3 seeded events ship as prebuilt HTML |
| Client shell for dynamic records | `event-detail.jsx`, `apply-entry.jsx`, `organizer-event.jsx` | Events created in the browser still resolve by id at runtime |
| `next/font` | `layout.jsx` | Self-hosted fonts, `font-display: swap`, zero CLS |
| `next/image` | all imagery | Responsive `sizes`, lazy by default, `priority` only on the hero |

Build output: **17 routes**, 16 static/SSG + 1 dynamic (`/api/health`).

---

## 3. State management

A single reducer + Context in [`src/lib/store.jsx`](../src/lib/store.jsx).

### Why a reducer and not a state library?

Every mutation in this product is a **small transition over one normalized
object** (approve an application → mark a stall booked). A reducer keeps all
transitions in one auditable switch, which maps 1:1 to future REST endpoints.
No external dependency needed.

### Shape

```js
{
  settings,              // object  — master-admin site settings
  organizers,            // array   — registered organizer accounts
  currentOrganizerId,    // string  — "acting as" identity in the console
  events,                // array   — seeds + organizer-created events
  layouts,               // object  — ONLY user-created ground plans, keyed by eventId
  applications,          // array   — vendor applications
  overrides,             // object  — { [eventId]: { [stallId]: "booked" } }
}
```

Two deliberate choices:

1. **`layouts` holds only user-created plans.** Seeded plans stay in
   `src/data/layouts.json` and are read through `useLayout()`, which falls back
   to the seed. This keeps `localStorage` small and the seed immutable.
2. **`overrides` is a sparse diff, not a copy of every stall.** A ground with
   180 stalls persists only the handful that changed state.

### Actions

| Action | Panel | Effect |
| --- | --- | --- |
| `submit` | Vendor | Append a new application (`status: "pending"`) |
| `approve` | Organizer | Run allotment → `approved` + book stall, or `offer` |
| `reject` | Organizer | Mark `rejected` |
| `pickAlt` | Vendor | Resolve an `offer` by choosing any open stall |
| `registerOrganizer` | Organizer | Create account and switch identity to it |
| `setCurrentOrganizer` | Organizer | Switch "acting as" identity |
| `createEvent` | Organizer | Add event + its layout, bump `eventsHosted` |
| `saveSettings` | Admin | Patch site settings |
| `toggleOrganizer` / `toggleVerifyOrganizer` | Admin | Suspend/reinstate, verify/unverify |
| `toggleEventPublished` / `toggleEventFeatured` | Admin | Visibility controls |
| `reset` | All | Clear `localStorage`, restore JSON seeds |

### Selectors (all memoized)

| Hook | Returns |
| --- | --- |
| `useStore()` | Full state + action creators |
| `useEventById(id)` | One event (seed or created) |
| `useLayout(eventId)` | Resolved layout — user-created, else seed |
| `usePublicEvents()` | Published events of non-suspended organizers, featured first |
| `useCurrentOrganizer()` | The "acting as" organizer record |
| `useEventBoard(eventId)` | `{ layout, statuses, stats, apps }` for one event |

### Hydration safety

Seed state renders on the server **and** on first client paint; `localStorage`
is read inside `useEffect` after mount and dispatched as a `hydrate` action.
This avoids SSR/CSR markup mismatches. Writes are skipped until `hydrated` is
true so an empty initial state can never overwrite saved data.

---

## 4. The stall map (`stall-map.jsx`)

The movie-seat renderer, shared by the vendor wizard, the organizer board and
the offer picker — one component, three modes via props.

```jsx
<StallMap
  layout={layout}          // { canvas, features, zones }
  statuses={statuses}      // { "A-1": "available" | "booked" }
  selectedIds={prefs}      // ordered → renders 1 / 2 / 3 rank badges
  onPick={fn}
  interactive={true}       // false = read-only (organizer view)
  numbered={true}          // false = single-select (offer picker)
/>
```

**Performance:** each tile is a `memo`-ized `StallTile`. A 180-stall ground
re-renders only the tiles whose `status` or `rank` actually changed — tapping a
stall touches 1–2 tiles, not 180. Zone stall arrays are built inside
`useMemo`, and the rank lookup is a `Map` (O(1)) rather than `indexOf`.

**Layout:** blocks are absolutely positioned as **percentages** of a 24 × 17
coordinate grid wrapped in an `aspect-[24/17]` box, so one authored plan scales
perfectly from a 760 px scroll container to an ultrawide monitor.

---

## 5. The ground editor (`ground-editor.jsx`)

Three columns: **palette → canvas → inspector**.

* **Palette** — stall zone, stage, entry, exit, attraction, service. New blocks
  are auto-placed by `findSpot()`, a scanline search for the first free
  rectangle, so nothing ever spawns on top of something else.
* **Canvas** — pointer-event dragging with grid snapping. Movement is throttled
  with `requestAnimationFrame` and coordinates are clamped to the canvas, so
  dragging stays smooth and blocks can't escape the ground.
* **Inspector** — context-aware editing of the selected block: label, icon,
  width/height, or (for zones) name, tier, price, rows and columns.
* **Validation** — live overlap detection highlights colliding blocks in red,
  and the wizard refuses to advance until the ground has at least one stall
  zone, one gate, and a price on every zone.

---

## 6. Performance notes

| Decision | Benefit |
| --- | --- |
| `memo` on stall tiles, stat cards, application rows | Big grids stay at 60 fps |
| `useMemo` for every derived list (sorting, filtering, stats) | No recompute on unrelated renders |
| `useCallback` for all handlers passed into memoized children | Preserves memoization |
| Sparse `overrides` diff | Tiny `localStorage` payload |
| `rAF`-throttled drag | One DOM write per frame |
| `IntersectionObserver` reveals (`reveal.jsx`), self-disconnecting | No scroll listeners |
| CSS-only animations (`@keyframes` in `@theme`) | GPU-composited, no JS animation loop |
| Per-icon `lucide-react` imports | Only used glyphs enter the bundle |
| `prefers-reduced-motion` honored in `globals.css` | Accessibility |

---

## 7. Styling system

Tailwind v4, configured entirely in CSS (no `tailwind.config.js`):

```css
@theme {
  --color-ink-950: #0a0a0d;    /* backgrounds */
  --color-cream-50: #f4f1e8;   /* text */
  --color-brand-400: #f6a928;  /* primary amber */
  --color-mint-400:  #34d399;  /* available / success */
  --color-rose-400:  #fb7185;  /* taken / danger */
  --color-lilac-400: #a78bfa;  /* attractions / offers */
  --animate-rise: ...; --animate-marquee: ...; --animate-pulse-soft: ...;
}
```

Reusable primitives live in `src/components/ui.jsx` (`btnPrimary`, `btnGhost`,
`Eyebrow`, `SectionHeading`, `StatusBadge`, `ProgressBar`) and semantic classes
`.surface`, `.dotted-ground`, `.text-outline`, `.reveal` live in `globals.css`.

---

## 8. Backend layer (MongoDB + Mongoose)

The API lives inside the same Next.js app as route handlers — one deployment,
one `npm start`, no CORS.

| Concern | Approach |
| --- | --- |
| Connection | Promise memoized on `globalThis` → exactly one pool per process, survives hot reload |
| Isolation | Everything server-only sits in `src/lib/server/` and `src/models/`; client bundles never import it |
| Errors | One `handler()` wrapper connects, catches, and maps `ApiError` / Mongoose `ValidationError` / `CastError` / `E11000` / connection loss to clean JSON |
| Auth + RBAC | Argon2id hashes (legacy bcrypt upgraded on login) + JWT in an `httpOnly` cookie (Bearer also accepted); centralized permission matrix (`lib/permissions.js` + `server/rbac.js`) enforced per route with ownership checks; login/register rate-limiting, CSRF origin guard, security headers |
| Stalls | Derived from the layout, never stored — only `bookings` rows persist |
| Concurrency | Unique index on `bookings {event, stallId}` + transaction when available + bounded retry on `E11000` |
| Degradation | `/api/health` stays 200 and reports `db: "down"`; data routes return `503` with a clear message |

The allotment service is the heart of the system and is proven against a
6-way concurrent approval for one stall: exactly one booking wins, the rest
cascade to their next free preference, zero duplicates. Details and the full
endpoint table are in [`API.md`](./API.md).

## 9. Frontend ↔ backend wiring (implemented)

`lib/store.jsx` is connected to the API in `src/app/api/` with **no component
changes** — every component still talks to the same store actions/selectors:

1. **Boot** — on mount the store fetches `GET /api/bootstrap` (settings +
   public events with layouts/availability, plus all organizers and
   applications) and merges `GET /api/admin/events` so drafts appear in the
   organizer/admin panels. API availability is converted into the store's
   sparse `overrides` booked-stall diff, so `statusMap()`/`eventStats()` keep
   working unchanged.
2. **Mutations** — each action dispatches its local transition immediately
   (optimistic), then calls its endpoint (mapping in `API.md` §7) as the
   seeded demo account for that role, and reconciles with the server DTO +
   fresh availability. Admin toggles/settings revert if the call fails.
3. **Fallback** — if the API is unreachable or the DB is unseeded, the store
   remains in demo mode (JSON fixtures + `localStorage`) instead of breaking.
   `src/data/*.json` therefore stays: it feeds `POST /api/seed`, SSG params
   and the builder resources.
