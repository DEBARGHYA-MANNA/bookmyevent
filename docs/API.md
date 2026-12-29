# API Reference

The backend is implemented as **Next.js App Router route handlers** running on
the Node.js runtime, backed by **MongoDB via Mongoose**. It lives in the same
deployment as the frontend — no separate server process.

* Base URL: `/api`
* Every response uses the envelope `{ success, data }` or `{ success, message, details? }`
* Auth: JWT in an `httpOnly` cookie (`bme_token`), or `Authorization: Bearer <token>`
* All handlers are `dynamic = "force-dynamic"` (never statically cached)

---

## 1. Setup

```bash
# 1. Point at your database
#    .env
MONGODB_URI=mongodb://127.0.0.1:27017/bookmyevent
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d
SEED_TOKEN=let-me-seed

# 2. Run the app
npm run dev          # or: npm run build && npm run start

# 3. Load the Kolkata demo dataset
npm run seed          # = node scripts/seed.mjs (see .env.example)
```

> **Transactions:** the allotment service uses a MongoDB transaction when the
> deployment supports one (replica set or Atlas) and automatically falls back to
> a non-transactional path on a standalone `mongod`. Correctness never depends
> on it — the unique index on `bookings { event, stallId }` is the real guard.

### Demo logins (created by the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bookmyevent.in` | `Admin@123` |
| Organizer (Adda Events) | `hello@addaevents.in` | `Organizer@123` |
| Organizer (Bengal Tech) | `events@bengaltech.club` | `Organizer@123` |
| Vendor | `vendor@demo.in` | `Vendor@123` |

---

## 2. Collections

| Collection | Purpose | Key indexes |
| --- | --- | --- |
| `users` | Auth identities with a `role` | `email` unique |
| `organizers` | Organization profiles | `status` |
| `events` | Event + embedded `layout` (ground plan) | `slug` unique, `{published, featured, startDate}` |
| `applications` | Vendor applications with 3 ranked preferences | `code` unique, `{event, status}` |
| `bookings` | One doc per allotted stall | **`{event, stallId}` unique** ← anti double-booking |
| `settings` | Singleton site configuration | `key` unique |

Stalls are **derived, never stored**: zone `A` with `rows:2, cols:6` yields
`A-1 … A-12`. Availability = all derivable ids − booked ids.

---

## 3. Endpoints

### Health & setup

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ ok, db: "up"\|"down", time }`. Always 200 while the app is alive. |
| `POST` | `/api/seed` | seed token | Wipe + reseed from the JSON fixtures. Body `{ token }`. |
| `GET` | `/api/bootstrap` | — | Settings + all public events with layouts and availability. One call boots the UI. |

### Auth

| Method | Path | Auth | Body |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | — | `{ role: "vendor"\|"organizer", name, email, password, phone }` |
| `POST` | `/api/auth/login` | — | `{ email, password }` → sets cookie, returns `{ user, token }` |
| `POST` | `/api/auth/logout` | — | clears the cookie |
| `GET` | `/api/auth/me` | — | `{ user, organizer }` (nulls when signed out) |

### RBAC & session security

| Role | Who | Can |
| --- | --- | --- |
| `vendor` | Stall applicant | Create applications, view **own**, resolve offers (`choose-stall`) |
| `organizer` | Event host (owns an organizer profile) | Create/update/delete **own** events, review **own** applications (approve → allotment, reject) |
| `admin` | Platform operator (seeded — cannot self-register) | Everything: settings, organizer verify/suspend, publish/feature any event, moderate any application |

- **Matrix:** `src/lib/permissions.js` is the single source of truth (15 permissions); server enforcement via `requirePermission()` in `src/lib/server/rbac.js` plus ownership checks in services/routes. Suspended organizers cannot create/edit/delete events or approve/reject, and their events stop accepting applications and disappear from public listings.
- **Passwords:** **Argon2id** for all new hashes; pre-existing bcrypt hashes verify and are upgraded transparently on next successful login. Registration requires 10+ characters with at least one letter and one number.
- **Sessions:** 7-day JWT (algorithm pinned to HS256) in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production), or `Authorization: Bearer` for API clients. Self-registration can only mint `vendor`/`organizer` — never `admin`.
- **Abuse controls:** rate limiting on login/register (10 attempts / 15 min / IP → `429` with retry hint), timing-safe login (dummy-hash verify for unknown emails), CSRF origin check on cookie-authenticated mutations, and security headers (`nosniff`, frame denial, referrer/permissions policies).
- **UI:** `/login` + `/register` (vendor/organizer picker), navbar session chip + sign-out, and live-mode role gates on the admin panel, organizer console/board, vendor desk and apply wizard. The server is always the authority; UI gates only mirror it. In demo-fallback mode (no DB) the panels keep their previous open behaviour.

### Events (public)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | — | Published events of **active** organizers. Query: `category, city, q, page, limit`. Featured first, then `startDate`. |
| `GET` | `/api/events/:slug` | — | Event + layout + availability |
| `GET` | `/api/events/:slug/stalls` | — | `{ statuses, zones, stats }` — identical shape to the frontend's local helpers |

### Events (organizer)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events` | organizer | Create event + validated ground layout |
| `PATCH` | `/api/events/:slug` | owner / admin | Update basics, publish state, or layout (layout locked once stalls are booked) |
| `DELETE` | `/api/events/:slug` | owner / admin | Only while zero bookings exist |
| `GET` | `/api/events/:slug/applications` | owner / admin | Review board, sorted pending → offer → approved → rejected, each with `expectedStallId` |

### Organizers

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/organizers/register` | organizer | Attach an organization profile to the account |
| `GET` | `/api/organizers/me` | organizer | Profile + all owned events (incl. drafts) + aggregate stats |

### Applications

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/applications` | vendor | Submit with **exactly 3** ranked preferences |
| `GET` | `/api/applications/mine` | vendor | Vendor desk across all events |
| `GET` | `/api/applications/:id` | owner / host / admin | By Mongo id **or** `BME-xxxx` code |
| `POST` | `/api/applications/:id/approve` | organizer / admin | **Runs the allotment** |
| `POST` | `/api/applications/:id/reject` | organizer / admin | Decline |
| `POST` | `/api/applications/:id/choose-stall` | vendor | Resolve an `offer`. Body `{ stallId }` |

### Admin

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/stats` | Organizers, events, applications, stalls, GMV + platform fee |
| `GET` / `PATCH` | `/api/admin/settings` | Read / partially update site settings (range-validated) |
| `GET` | `/api/admin/organizers` | All organizations + owned event counts |
| `PATCH` | `/api/admin/organizers/:id` | `{ verified?, status? }` — suspending hides all their events |
| `GET` | `/api/admin/events` | All events incl. drafts, with occupancy |
| `PATCH` | `/api/admin/events/:id` | `{ published?, featured? }` — accepts id or slug |

---

## 4. The allotment endpoint in detail

`POST /api/applications/:id/approve`

```jsonc
// 200 — a preference was free
{
  "success": true,
  "data": {
    "application": { "code": "BME-3101", "status": "approved", "allottedStallId": "B-1", ... },
    "allottedStallId": "B-1",
    "outcome": "approved",
    "availability": { "statuses": { "A-1": "available", ... }, "zones": [...], "stats": {...} }
  }
}

// 200 — all three preferences were taken
{
  "success": true,
  "data": { "application": { "status": "offer", ... }, "allottedStallId": null, "outcome": "offer" }
}

// 409 — already decided
{ "success": false, "message": "This application is already approved" }
```

### Algorithm (`src/lib/server/allotment.js`)

1. Open a transaction (when supported).
2. Load the application — `409` unless `status === "pending"`.
3. Authorize: the event must belong to the calling organizer (admins bypass).
4. Read all booked stall ids for the event.
5. Walk `preferences` **in rank order**, take the first one not booked.
6. **Found** → insert a `bookings` doc, set `approved` + `allottedStallId`.
   **None** → set `status: "offer"` and book nothing.
7. On `E11000` (a competing approval won the stall) → retry, up to 3 attempts.

### Verified behaviour

| Scenario | Result |
| --- | --- |
| 1st choice free | Allots the 1st choice |
| 1st & 2nd taken | Allots the 3rd — *verified: `BME-3101` → `B-1`* |
| All 3 taken | `outcome: "offer"`, nothing booked — *verified: `BME-3105`* |
| Vendor resolves an offer | `choose-stall` books it and flips to `approved` |
| **6 concurrent approvals for the same stall** | **Exactly 1 wins; the other 5 cascade to their next free preference. 0 double-bookings.** |
| Approve twice | `409 This application is already approved` |
| Organizer suspended | Their events vanish from `GET /api/events` |

---

## 5. Validation rules (enforced server-side)

* `preferences`: exactly 3, distinct, matching `/^[A-H]-\d+$/`, and derivable
  from that event's layout.
* A vendor may apply **many times** — different events *and* the same event.
  Only an exact duplicate of their own still-pending preference set is blocked.
* Rejects an application whose three preferences are already all booked.
* Dates: `endDate >= startDate`, `startDate` must be in the future on create.
* `footfall >= 500`; `zone.price >= 500`; `rows` 1–6; `cols` 2–10.
* Layout needs ≥ 1 zone and ≥ 1 `entry`/`exit` feature.
* Layout blocks must stay inside the canvas and **must not overlap**
  (a zone's footprint counts `rows + 2` to include its header).
* Suspended organizers cannot create or edit events.
* Ground plans lock once any stall is booked.

## 6. Error codes

| Status | Meaning |
| --- | --- |
| `400` | Validation failed (`details` carries field errors) |
| `401` | Not signed in |
| `403` | Wrong role, or not your resource |
| `404` | Not found / unpublished |
| `409` | Conflict — stall taken, already decided, duplicate |
| `503` | MongoDB unreachable |
| `500` | Unexpected (stack logged server-side, never returned) |

---

## 7. Wiring the existing frontend — ✅ done

The store in `src/lib/store.jsx` is connected to this API with **no component
changes**: it boots from `GET /api/bootstrap` (which also returns `organizers`,
`applications` and `demoVendorId` so the panels have everything they need),
merges the admin event list for drafts, applies each mutation optimistically,
then syncs it to its endpoint and reconciles with the server response
(including fresh stall availability after allotments). Calls authenticate as
the seeded demo accounts (see `DEMO_PASSWORDS` in the store) because the UI
intentionally has no sign-in screens.

**Graceful fallback:** if the API/DB is unreachable (e.g. a deployment without
`MONGODB_URI`, or an unseeded database), the store stays on the JSON fixtures
+ `localStorage` demo mode so the site is never blank. Seed the database and
the next load switches to live mode automatically. The JSON fixtures stay in
the repo — they are what `POST /api/seed` imports, plus SSG params and the
event-builder resources.

Each store action maps 1:1 to an endpoint:

| Store action | Endpoint |
| --- | --- |
| initial state | `GET /api/bootstrap` |
| `submit` | `POST /api/applications` |
| `approve` | `POST /api/applications/:id/approve` |
| `reject` | `POST /api/applications/:id/reject` |
| `pickAlt` | `POST /api/applications/:id/choose-stall` |
| `registerOrganizer` | `POST /api/organizers/register` |
| `createEvent` | `POST /api/events` |
| `saveSettings` | `PATCH /api/admin/settings` |
| `toggleOrganizer` | `PATCH /api/admin/organizers/:id` `{status}` |
| `toggleVerifyOrganizer` | `PATCH /api/admin/organizers/:id` `{verified}` |
| `toggleEventPublished` | `PATCH /api/admin/events/:id` `{published}` |
| `toggleEventFeatured` | `PATCH /api/admin/events/:id` `{featured}` |

Because `GET /api/events/:slug/stalls` returns the same `{ statuses, zones,
stats }` shape that `statusMap()` / `eventStats()` produce locally, the
components need **no changes** — only the data source does.
