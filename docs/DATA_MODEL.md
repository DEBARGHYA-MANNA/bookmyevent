# Data Model

All seed data lives in `src/data/` as plain JSON. These shapes are the contract
the future MongoDB collections must honour.

---

## 1. `events.json` — array of events

```jsonc
{
  "id": "hooghly-beats",                    // slug, unique
  "name": "Hooghly Beats Music Fest",
  "tagline": "Three riverside nights of indie, folk-fusion and electronica.",
  "category": "Music",                      // must exist in settings.categories
  "city": "Kolkata · Salt Lake",
  "venue": "Nicco Park Open Arena",
  "address": "Sector IV, Bidhannagar, Kolkata 700106",
  "startDate": "2026-03-20",                // ISO date, must be in the future
  "endDate": "2026-03-22",                  // >= startDate
  "gatesOpen": "4:00 PM onwards",
  "image": "/images/music-fest.jpg",
  "accent": "#F6A928",                      // hex, drives per-event accents
  "footfall": 42000,
  "published": true,                        // admin/organizer visibility switch
  "featured": true,                         // sorts first on the explore grid
  "organizerId": "org-adda",                // → organizers.json
  "categories": ["Food & Beverage", "..."], // vendor categories accepted
  "about": "Long-form description…",
  "attractions": [
    { "icon": "Music", "name": "Main Mancha", "desc": "10,000-capacity arena" }
  ],
  "perks": ["Power & water hookups per stall", "..."],
  "organizer": { "name": "Adda Events Collective", "eventsHosted": 26, "rating": 4.8 }
}
```

> `organizer` is a denormalized snapshot for fast card rendering; `organizerId`
> is the real relationship. In MongoDB, keep the ref and populate on read.

**Valid `icon` values** (rendered by `lucide-react`): `Music`, `Disc3`,
`FerrisWheel`, `CookingPot`, `Beer`, `Sparkles`, `Presentation`, `Bot`,
`Rocket`, `BatteryCharging`, `Wrench`, `DoorOpen`, `LogOut`.

---

## 2. `layouts.json` — ground plans keyed by `eventId`

### Coordinate system

Every ground is authored on a **24 columns × 17 rows** grid. All `x/y/w/h`
values are grid cells, rendered as percentages inside an `aspect-[24/17]` box,
so plans are resolution-independent.

```
 (0,0) ────────────── 24 cols ──────────────▶ x
   │  ┌───────────────────────────────────┐
   │  │        [ stage  x:9 y:0 w:6 ]     │
 17 │  │  [zone B]     [zone A]   [zone C] │
rows│  │        [ attraction ]             │
   │  │        [  gate / entry  ]          │
   ▼  └───────────────────────────────────┘
   y
```

```jsonc
{
  "hooghly-beats": {
    "canvas": { "cols": 24, "rows": 17 },

    "features": [                            // non-bookable blocks
      { "type": "stage",      "label": "Main Mancha", "icon": "Music", "x": 9, "y": 0, "w": 6, "h": 2 },
      { "type": "entry",      "label": "Gate A · Main", "x": 10, "y": 15, "w": 4, "h": 2 },
      { "type": "exit",       "label": "Exit Gate",     "x": 22, "y": 5,  "w": 2, "h": 2 },
      { "type": "attraction", "label": "Sky Wheel", "icon": "FerrisWheel", "x": 0, "y": 8, "w": 2, "h": 3 },
      { "type": "service",    "label": "Crew Point", "x": 0, "y": 5, "w": 2, "h": 2 }
    ],

    "zones": [                               // bookable stall blocks
      {
        "id": "A",                           // single letter, unique per layout
        "name": "Stage Front Circle",
        "tier": "Premium",                   // Premium|Prime|Signature|Standard|Classic|Value
        "price": 18500,                      // ₹ per stall for the whole event
        "x": 9, "y": 3,
        "w": 6,                              // visual width in grid cells
        "rows": 2, "cols": 6                 // → 12 stalls: A-1 … A-12
      }
    ],

    "booked": ["A-2", "A-5", "B-3"]          // pre-sold stalls in the seed
  }
}
```

**Feature types:** `stage` · `entry` · `exit` · `attraction` · `service`.

### Stall IDs

Stalls are **derived, never stored**: zone `A` with `rows: 2, cols: 6` yields
`A-1 … A-12`, numbered left→right, top→bottom. A stall's price and tier come
from its parent zone. This keeps a 180-stall ground at ~5 lines of JSON.

---

## 3. `applications.json` — vendor applications

```jsonc
{
  "id": "BME-3101",
  "mine": true,                     // demo flag: shows on /applications
  "eventId": "hooghly-beats",
  "vendorName": "Rounak Dutta",
  "businessName": "Telebhaja Tales",
  "category": "Food & Beverage",
  "email": "rounak@telebhajatales.in",
  "phone": "9830241765",
  "setup": "2 canopy counters · 2 kVA power",
  "note": "Crispy telebhaja and beguni with 12 dips…",
  "preferences": ["A-2", "A-5", "B-1"],   // EXACTLY 3, ordered 1st → 2nd → 3rd
  "status": "pending",                    // pending|approved|rejected|offer
  "allottedStallId": null,                // set when approved
  "submittedAt": "2026-02-24"
}
```

### Status lifecycle

```
            ┌──────────► rejected        (organizer declines)
            │
 pending ───┼──────────► approved        (a preference was free)
            │              ▲
            └──► offer ────┘             (all 3 taken → vendor picks an open stall)
```

A vendor may hold **many applications** across events and within one event.

---

## 4. `organizers.json`

```jsonc
{
  "id": "org-adda",
  "name": "Adda Events Collective",
  "contact": "Sourav Banerjee",
  "email": "hello@addaevents.in",
  "phone": "9830104206",
  "city": "Kolkata",
  "rating": 4.8,                 // null for new sign-ups
  "eventsHosted": 26,
  "joinedAt": "2023-06-14",
  "verified": true,              // admin-controlled badge
  "status": "active",            // active | suspended → hides all their events
  "about": "Full-stack festival producers…"
}
```

---

## 5. `settings.json` — master admin, site-wide

```jsonc
{
  "siteName": "bookmyevent",
  "tagline": "The stall-booking layer for Kolkata's live events",
  "supportEmail": "support@bookmyevent.in",
  "supportPhone": "+91 33 4000 2026",
  "commissionPct": 8,                 // platform fee on allotted stalls
  "gstPct": 18,
  "announcement": { "enabled": true, "text": "Kolkata spring season is live…" },
  "categories": ["Music", "Food & Drinks", "Technology", "Art & Culture", "Flea & Lifestyle"],
  "allowOrganizerSignup": true,       // gates /organizer/register
  "autoVerifyOrganizers": true,       // skip manual KYC on sign-up
  "maintenanceMode": false
}
```

---

## 6. `builder.json` — event-builder resources

| Key | Purpose |
| --- | --- |
| `locations` | Kolkata grounds offered in the area dropdown (Eco Park, Nicco Park, Milan Mela, Science City, Prinsep Ghat…) |
| `templates` | 3 preloaded ground plans (`tpl-riverside`, `tpl-avenue`, `tpl-arena`) — same shape as a layout's `features` + `zones` |
| `vendorCategories` | Event category → vendor categories accepted |
| `defaultPerks` | Perks applied to newly created events |
| `accentByCategory` / `imageByCategory` | Auto-branding for new events |

---

## 7. The allotment algorithm

Implemented in `allocate()` (`src/lib/data.js`) and the `approve` case of the
reducer (`src/lib/store.jsx`).

```js
function allocate(preferences, layout, overrides) {
  const map = statusMap(layout, overrides);        // { "A-1": "available" | "booked" }
  return preferences.find((id) => map[id] === "available") || null;
}
```

On **approve**:

| Outcome | Result |
| --- | --- |
| `allocate()` returns a stall | `status → "approved"`, `allottedStallId = stall`, stall marked `booked` |
| `allocate()` returns `null` | `status → "offer"` — vendor picks any open stall via `pickAlt` |

Guarantees:

* **Rank is respected** — `find()` scans 1st → 2nd → 3rd, never out of order.
* **No double-booking** — the stall flips to `booked` in the same reducer
  transition that approves the application (atomic in the client).
* **Idempotent** — `approve` is a no-op unless `status === "pending"`;
  `pickAlt` re-validates availability before committing.

> In the backend this **must** run inside a MongoDB transaction with a unique
> index on `{ eventId, stallId }` — see `BACKEND_PROMPT.md` §7.

---

## 8. Derived helpers (`src/lib/data.js`)

| Function | Returns |
| --- | --- |
| `buildStalls(layout, overrides)` | Flat array of `{ id, num, zoneId, status }` |
| `statusMap(layout, overrides)` | `{ stallId: status }` for O(1) lookups |
| `zoneStats(layout, overrides)` | Zones enriched with `total` and `left` |
| `eventStats(layout, overrides)` | `{ total, left, bookedCount, revenue, zones }` |
| `stallZone(layout, stallId)` | Parent zone of a stall (price/tier lookup) |
| `minPrice(layout)` / `totalStalls(layout)` | "Stalls from ₹X" / capacity |
| `allocate(prefs, layout, overrides)` | Best free preference, or `null` |

All are **pure functions of `(layout, overrides)`** — they work identically for
seeded plans and organizer-created ones, on server or client.
