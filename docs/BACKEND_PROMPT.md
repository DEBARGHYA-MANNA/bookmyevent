# Backend Generation Prompt

> **Note — a backend already ships with this repo.**
> The MongoDB + Mongoose API is **implemented and tested** as Next.js route
> handlers in `src/app/api/` — see [`API.md`](./API.md). Use this prompt only if
> you want to extract that backend into a **standalone Express service** (for
> example to scale or deploy it separately from the frontend). The data model,
> endpoint names and allotment rules below match the shipped implementation
> exactly, so the two are drop-in compatible.

Copy everything inside the box below into your AI coding agent (or hand it to a
developer) to produce a standalone Express backend for **bookmyevent**.

It is written to match the existing Next.js frontend exactly: the endpoint names
mirror the reducer actions in `src/lib/store.jsx`, and the payload shapes mirror
`docs/DATA_MODEL.md`.

---

````text
# ROLE
You are a senior backend engineer with 10 years of production Node.js
experience. Build the complete backend for "bookmyevent", a stall-booking
platform for live events in Kolkata, India (a BookMyShow-style product, but
vendors book exhibition stalls on an event ground instead of cinema seats).

# NON-NEGOTIABLE STACK CONSTRAINTS
- Runtime:  Node.js (LTS), ES modules ("type": "module"). 
- Framework: Express.js. 
- Database: MongoDB, accessed via Mongoose ODM. 
- Language: JavaScript ONLY. Do NOT write a single .ts or .tsx file. No
  TypeScript, no JSDoc-based type generation, no build/transpile step.
- NOTHING ELSE. Do not introduce: other databases (no Postgres/Redis/SQLite),
  other frameworks (no Nest/Fastify/Koa/GraphQL/tRPC), ORMs other than Mongoose,
  message queues, Docker orchestration, or cloud SDKs.
- Allowed minimal dependencies ONLY (justify any addition):
  express, mongoose, dotenv, cors, cookie-parser, jsonwebtoken, bcryptjs,
  express-rate-limit, morgan.  Dev: nodemon.
- Keep the codebase SIMPLE and readable. No clever abstractions, no dependency
  injection containers, no repository/unit-of-work layers. Plain
  routes → controllers → services → models.

# PRODUCT MODEL (read carefully — this is the whole domain)
Three actors:
1. ADMIN   — one master account. Manages site settings, verifies/suspends
             organizers, publishes/features events.
2. ORGANIZER — registers an organization, creates UNLIMITED events, designs each
             event's ground map on a canvas (stages, entries, exits,
             attractions, service blocks and stall zones), and approves or
             rejects vendor applications.
3. VENDOR  — browses published events, submits an application choosing EXACTLY
             THREE preferred stalls in ranked order (1st, 2nd, 3rd). A vendor
             may apply MULTIPLE TIMES — to different events and to the same
             event — so one business can run several stalls.

THE CORE ALLOTMENT RULE (most important logic in the system):
When an organizer approves a pending application:
  - Scan the vendor's preferences in rank order (1st, then 2nd, then 3rd).
  - Allot the FIRST preference that is still available; mark that stall booked
    and set the application to "approved" with allottedStallId.
  - If ALL THREE are already taken, set the application status to "offer"
    (do NOT reject). The vendor then chooses any still-available stall on the
    ground, which books it and flips the application to "approved".
This must be race-safe: two organizers approving simultaneously must never
double-book one stall.

# GROUND MAP / STALL GEOMETRY
Each event has ONE layout authored on a 24 columns x 17 rows grid:
  layout = {
    canvas:   { cols: 24, rows: 17 },
    features: [ { type, label, icon, x, y, w, h } ],   // non-bookable blocks
    zones:    [ { id, name, tier, price, x, y, w, rows, cols } ]
  }
  feature.type ∈ "stage" | "entry" | "exit" | "attraction" | "service"
  zone.id      = single uppercase letter, unique within the layout ("A".."H")
  zone.tier    ∈ "Premium"|"Prime"|"Signature"|"Standard"|"Classic"|"Value"
  zone.price   = INR per stall for the whole event (integer, >= 500)

STALLS ARE DERIVED, NOT STORED AS DOCUMENTS.
Zone "A" with rows:2, cols:6 produces stalls "A-1".."A-12" (left→right,
top→bottom). Only BOOKINGS are persisted, as a separate collection. Compute
availability as: all derivable stall ids MINUS booked stall ids.
Write a shared helper `buildStallIds(layout)` and `getAvailability(eventId)`
used by every endpoint that reports stall state.

# DATA MODEL (Mongoose collections)
users         { _id, role: "admin"|"organizer"|"vendor", name, email (unique,
                lowercase), passwordHash, phone, organizerId?, createdAt }
organizers    { _id, name, contact, email, phone, city, about, rating (Number|null),
                eventsHosted (Number, default 0), verified (Bool), 
                status: "active"|"suspended", joinedAt }
events        { _id, slug (unique), name, tagline, category, city, venue, address,
                startDate (Date), endDate (Date), gatesOpen, image, accent,
                footfall (Number), published (Bool), featured (Bool),
                organizer (ObjectId ref), categories [String], about,
                attractions [{ icon, name, desc }], perks [String],
                layout { canvas, features[], zones[] }, createdAt }
applications  { _id, code (e.g. "BME-3101", unique), event (ObjectId ref),
                vendor (ObjectId ref user), vendorName, businessName, category,
                email, phone, setup, note,
                preferences [String] (length EXACTLY 3, all must be valid and
                  distinct stall ids of that event's layout),
                status: "pending"|"approved"|"rejected"|"offer",
                allottedStallId (String|null), submittedAt, decidedAt }
bookings      { _id, event (ObjectId ref), stallId (String),
                application (ObjectId ref), vendor (ObjectId ref), price (Number),
                createdAt }
                >>> UNIQUE COMPOUND INDEX { event: 1, stallId: 1 } <<<
settings      { _id (singleton), siteName, tagline, supportEmail, supportPhone,
                commissionPct (0-30), gstPct (0-28), 
                announcement { enabled, text }, categories [String],
                allowOrganizerSignup (Bool), autoVerifyOrganizers (Bool),
                maintenanceMode (Bool) }

Indexes: events{slug}, events{published,featured,startDate},
applications{event,status}, applications{vendor}, bookings{event,stallId} unique.

# FOLDER STRUCTURE (create exactly this)
backend/
├── src/
│   ├── server.js                 # boot: connect DB, start listener
│   ├── app.js                    # express app: middleware, routes, error handler
│   ├── config/
│   │   ├── env.js                # read + validate process.env, fail fast
│   │   └── db.js                 # mongoose.connect with retry
│   ├── models/
│   │   ├── user.model.js  organizer.model.js  event.model.js
│   │   └── application.model.js  booking.model.js  settings.model.js
│   ├── routes/
│   │   ├── index.js              # mounts all routers under /api
│   │   ├── auth.routes.js   organizer.routes.js  event.routes.js
│   │   └── application.routes.js  admin.routes.js  health.routes.js
│   ├── controllers/              # one per route file, thin: parse → service → respond
│   ├── services/
│   │   ├── allotment.service.js  # THE core algorithm (transactional)
│   │   ├── stall.service.js      # buildStallIds, getAvailability, zone stats
│   │   ├── event.service.js  application.service.js  admin.service.js
│   ├── middleware/
│   │   ├── auth.js               # verify JWT → req.user
│   │   ├── requireRole.js        # requireRole("admin"|"organizer"|"vendor")
│   │   ├── validate.js           # tiny hand-rolled body validator (no zod/joi)
│   │   ├── notFound.js  errorHandler.js
│   ├── utils/
│   │   ├── asyncHandler.js       # wrap async controllers
│   │   ├── ApiError.js           # status + message + details
│   │   ├── apiResponse.js        # { success, data, message } envelope
│   │   └── slugify.js  codes.js  # slug + "BME-xxxx" code generator
│   └── seed/
│       └── seed.js               # import the frontend JSON fixtures
├── .env.example
├── .gitignore
├── package.json
└── README.md

# API CONTRACT (all under /api, JSON in/out, envelope { success, data, message })

AUTH
  POST   /api/auth/register           { role, name, email, password, phone }
  POST   /api/auth/login              { email, password } → JWT (httpOnly cookie + body)
  POST   /api/auth/logout
  GET    /api/auth/me                 → current user + organizer profile if any

PUBLIC
  GET    /api/health                  → { ok: true, db: "up" }
  GET    /api/bootstrap               → { settings, events (public), categories }
                                        (single call that boots the frontend)
  GET    /api/events                  ?category&city&q&page&limit
                                        → published events of non-suspended
                                          organizers, featured first then
                                          startDate ascending
  GET    /api/events/:slug            → event + layout + zone stats
  GET    /api/events/:slug/stalls     → { statuses: { "A-1": "available"|"booked" },
                                          zones: [...with total/left],
                                          stats: { total, left, bookedCount, revenue } }

ORGANIZER (role: organizer)
  POST   /api/organizers/register     create organization profile
  GET    /api/organizers/me           profile + aggregate stats
  GET    /api/organizers/me/events    all events owned (incl. drafts)
  POST   /api/events                  create event + layout  (validate layout!)
  PATCH  /api/events/:id              update basics and/or layout
  PATCH  /api/events/:id/publish      { published: bool }
  DELETE /api/events/:id              only if it has zero bookings
  GET    /api/events/:id/applications ?status  → review board
  POST   /api/applications/:id/approve  >>> runs the allotment algorithm <<<
  POST   /api/applications/:id/reject

VENDOR (role: vendor)
  POST   /api/applications            { eventSlug, businessName, vendorName,
                                        email, phone, category, setup, note,
                                        preferences: ["A-2","A-5","B-1"] }
  GET    /api/applications/mine       all of this vendor's applications
  GET    /api/applications/:id
  POST   /api/applications/:id/choose-stall  { stallId }   // resolves an "offer"

ADMIN (role: admin)
  GET    /api/admin/stats             organizers, events, applications, GMV,
                                      platform fee (GMV * commissionPct / 100)
  GET    /api/admin/settings
  PATCH  /api/admin/settings          partial update, validate ranges
  GET    /api/admin/organizers
  PATCH  /api/admin/organizers/:id/verify    { verified: bool }
  PATCH  /api/admin/organizers/:id/status    { status: "active"|"suspended" }
  GET    /api/admin/events
  PATCH  /api/admin/events/:id/publish       { published: bool }
  PATCH  /api/admin/events/:id/feature       { featured: bool }

# CRITICAL IMPLEMENTATION DETAIL — allotment.service.js
Implement `approveApplication(applicationId, organizerUser)` as:
  1. Start a mongoose session + transaction.
  2. Load the application; 409 unless status === "pending".
  3. Authorize: the application's event must belong to this organizer.
  4. Load the event layout; compute booked stall ids for that event.
  5. Walk preferences IN ORDER; pick the first not-booked id.
  6a. If found → create a bookings doc { event, stallId, application, vendor,
      price: priceOfZone(stallId) } (the UNIQUE index is the real guard),
      set application.status="approved", allottedStallId, decidedAt. Commit.
  6b. If none found → set application.status="offer", decidedAt. Commit.
  7. On duplicate-key error (E11000) abort, retry ONCE from step 2; if it fails
     again return 409 "stall was just taken, please retry".
  8. Return the updated application plus fresh availability.
`chooseStall(applicationId, stallId, vendorUser)` follows the same transactional
pattern but requires status === "offer" and validates the stall is derivable
from the layout and currently free.

# VALIDATION RULES (enforce server-side, never trust the client)
- preferences: exactly 3 entries, distinct, each matching /^[A-H]-\d+$/ AND
  derivable from that event's layout zones.
- A vendor MAY submit multiple applications for the same event, but reject a
  new application whose preferences exactly duplicate one of their own still
  pending applications for that event.
- endDate >= startDate; startDate must be in the future on create.
- footfall >= 500; zone.price >= 500; zone.rows 1-6; zone.cols 2-10.
- Layout must contain >= 1 zone and >= 1 feature of type "entry" or "exit".
- Layout blocks must not overlap (reuse the rectangle-overlap check: treat a
  zone's occupied height as rows + 2 to account for its header).
- Reject writes from suspended organizers with 403.
- If settings.allowOrganizerSignup is false, block organizer registration.
- If settings.maintenanceMode is true, return 503 for all non-admin,
  non-health routes.

# CROSS-CUTTING REQUIREMENTS
- Passwords: bcryptjs, 10 salt rounds. Never return passwordHash.
- JWT: HS256, 7-day expiry, httpOnly + sameSite cookie AND Authorization
  Bearer support. Secret from env.
- CORS: allow the Next.js origin from env, credentials: true.
- Rate limit: 100 req / 15 min globally; 10 req / 15 min on auth routes.
- Centralized error handler: ApiError → { success:false, message, details },
  mongoose ValidationError → 400, CastError → 400, E11000 → 409,
  unknown → 500 (log the stack, never leak it).
- morgan logging in development only.
- Graceful shutdown on SIGTERM/SIGINT (close server, then mongoose).
- Every async controller wrapped in asyncHandler — zero unhandled rejections.

# SEED SCRIPT (`npm run seed`)
Wipe and reseed from the frontend fixtures so the UI works immediately:
- settings from settings.json
- 2 organizers (Adda Events Collective, Bengal Tech Forum)
- 3 Kolkata events with their full layouts, all dated in the future:
    Hooghly Beats Music Fest  — Nicco Park Open Arena, Salt Lake
    Eco Eats Food Carnival    — Eco Park Gate 1, New Town
    Banglar Tech Utsav        — Science City Grounds, EM Bypass
- the seeded applications (mixed pending/approved/rejected), creating bookings
  for the approved ones so availability is consistent
- demo logins printed at the end:
    admin@bookmyevent.in / Admin@123
    hello@addaevents.in  / Organizer@123
    vendor@demo.in       / Vendor@123
IMPORTANT: seed at least one pending application whose 1st and 2nd preferences
are already booked (proves the 3rd-preference fallback) and one whose all three
preferences are booked (proves the offer flow).

# ENVIRONMENT (.env.example)
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/bookmyevent
JWT_SECRET=replace-me
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:3000

# DELIVERABLES
1. The complete folder structure above, every file implemented and runnable.
2. package.json scripts: "dev" (nodemon), "start", "seed".
3. README.md: setup, env vars, seed instructions, and a table of ALL endpoints
   with sample request/response JSON.
4. A short section in the README titled "Wiring the Next.js frontend" that maps
   each frontend store action to its endpoint:
     submit → POST /api/applications
     approve → POST /api/applications/:id/approve
     reject → POST /api/applications/:id/reject
     pickAlt → POST /api/applications/:id/choose-stall
     registerOrganizer → POST /api/organizers/register
     createEvent → POST /api/events
     saveSettings → PATCH /api/admin/settings
     toggleOrganizer → PATCH /api/admin/organizers/:id/status
     toggleVerifyOrganizer → PATCH /api/admin/organizers/:id/verify
     toggleEventPublished → PATCH /api/admin/events/:id/publish
     toggleEventFeatured → PATCH /api/admin/events/:id/feature

# ACCEPTANCE CRITERIA
- `npm install && npm run seed && npm run dev` works on a clean machine with
  only MongoDB running locally.
- Approving an application whose 1st choice is free allots the 1st choice.
- Approving one whose 1st and 2nd are taken allots the 3rd.
- Approving one whose all 3 are taken returns status "offer" and books nothing.
- Two concurrent approvals targeting the same stall: exactly one succeeds, the
  other receives the next free preference or a 409 — never a double booking.
- A suspended organizer's events disappear from GET /api/events.
- Zero TypeScript files in the repository.
````

---

## Integration notes (frontend side) — ✅ implemented

The Next.js frontend is wired to the shipped API with **no component changes**
(see `API.md` §7 for the action → endpoint table):

1. **Bootstrap** — the store fetches `GET /api/bootstrap` on mount (extended
   to also return organizers/applications), merges `/api/admin/events` for
   drafts, and converts server availability into its sparse booked-stall
   `overrides`, so the local `statusMap()`/`eventStats()` helpers keep
   producing identical results.
2. **Mutations** — each action is an optimistic dispatch plus a `fetch` to
   its endpoint, reconciled with the server DTO/availability on success
   (admin toggles/settings roll back on failure). Calls use the seeded demo
   accounts, since the UI intentionally has no sign-in screens.
3. **Fallback** — if the API/DB is down or unseeded, the store stays on the
   JSON fixtures + `localStorage` demo mode. `src/data/*.json` is therefore
   kept (it feeds `/api/seed`, SSG params and builder resources) rather than
   deleted.
