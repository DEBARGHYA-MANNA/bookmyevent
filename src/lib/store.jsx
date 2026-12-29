"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  SEED_APPLICATIONS,
  SEED_EVENTS,
  SEED_LAYOUTS,
  SEED_ORGANIZERS,
  SEED_SETTINGS,
  allocate,
  eventStats,
  statusMap,
} from "@/lib/data";

/**
 * Single store for the whole UI.
 *
 * Two modes, same components:
 *
 * 1. **Live API mode** — when `GET /api/bootstrap` succeeds (MongoDB is
 *    configured + seeded), initial state comes from the API and every
 *    action first applies locally (optimistic) then syncs to its REST
 *    endpoint, reconciling with the server's response. No localStorage.
 *    See docs/API.md §7 for the action → endpoint mapping.
 * 2. **Demo fallback** — if the API/DB is unreachable (e.g. a fresh Vercel
 *    deploy without `MONGODB_URI`), the store quietly stays on the JSON
 *    fixtures + localStorage so the site is never blank. Seeding the
 *    database flips it to live mode on the next load.
 *
 * Auth: live mode uses the real httpOnly session cookie (see /login and
 * /register). RBAC is enforced server-side (src/lib/server/rbac.js); the
 * client only mirrors it for UX (guards, hiding irrelevant actions).
 */

const KEY = "bme-state-v2";

/* ------------------------------------------------------------------ */
/*  API helpers (same-origin fetch → Next.js route handlers)           */
/* ------------------------------------------------------------------ */

async function fetchJson(path, { method = "GET", body, timeout = 12000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(path, {
      method,
      // The httpOnly session cookie carries auth (same-origin); never cache API GETs.
      credentials: "same-origin",
      ...(method === "GET" ? { cache: "no-store" } : {}),
      signal: ctrl.signal,
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success)
      throw new Error(json?.message || `Request failed (${res.status})`);
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/*  API DTO → frontend-shape mapping                                   */
/* ------------------------------------------------------------------ */

function bookedFromAvailability(availability) {
  const booked = {};
  if (availability?.statuses)
    for (const [stallId, status] of Object.entries(availability.statuses))
      if (status === "booked") booked[stallId] = "booked";
  return booked;
}

/** Split an event DTO into the stored event, its layout, and booked overrides. */
function splitEvent(dto) {
  const event = { ...dto };
  const availability = event.availability;
  delete event.availability;
  delete event.applications;
  delete event.applicationCounts;
  delete event.eventCount;
  return { event, layout: dto.layout || null, booked: bookedFromAvailability(availability) };
}

/** Normalize an application DTO (or raw doc) to the shape the UI expects. */
function normalizeApplication(app, { vendorId, events } = {}) {
  if (!app) return app;
  let eventId = app.eventId;
  if (!eventId && app.event) {
    const ref =
      typeof app.event === "object" ? app.event.slug || app.event._id || app.event.id : app.event;
    eventId = events?.find((e) => e._id === ref || e.id === ref)?.id || ref;
  }
  return {
    ...app,
    id: app.id || app.code,
    eventId,
    mine: app.mine ?? (vendorId ? String(app.vendorId || "") === String(vendorId) : false),
  };
}

/** Build a full store payload from /api/bootstrap (+ optional admin event list). */
function apiStateFromBootstrap(data, extraEvents) {
  const layouts = {};
  const overrides = {};
  const events = [];
  const addEvent = (dto) => {
    if (!dto?.id) return;
    const { event, layout, booked } = splitEvent(dto);
    const idx = events.findIndex((e) => e.id === event.id);
    if (idx >= 0) events[idx] = event;
    else events.push(event);
    if (layout) layouts[event.id] = layout;
    if (Object.keys(booked).length) overrides[event.id] = booked;
  };
  (data.events || []).forEach(addEvent);
  (extraEvents || []).forEach(addEvent); // admin list is a superset (incl. drafts)
  if (!events.length) return null;

  let organizers = (data.organizers || []).map((o) => ({ ...o }));
  if (!organizers.length) {
    // Fallback: synthesize organizer records from the events' snapshots.
    const byId = new Map();
    for (const e of events)
      if (e.organizerId && !byId.has(e.organizerId))
        byId.set(e.organizerId, {
          id: e.organizerId,
          name: e.organizer?.name || "Organizer",
          contact: "",
          email: "",
          phone: "",
          city: e.city || "Kolkata",
          about: "",
          rating: e.organizer?.rating ?? null,
          eventsHosted: e.organizer?.eventsHosted || 0,
          verified: !!e.organizer?.verified,
          status: "active",
          joinedAt: null,
        });
    organizers = [...byId.values()];
  }

  const vendorId = data.demoVendorId || null;
  const applications = (data.applications || []).map((a) =>
    normalizeApplication(a, { vendorId, events })
  );
  const currentOrganizerId =
    organizers.find((o) => o.email === "hello@addaevents.in")?.id ||
    organizers[0]?.id ||
    SEED_ORGANIZERS[0].id;

  return {
    settings: data.settings || SEED_SETTINGS,
    organizers,
    currentOrganizerId,
    events,
    layouts,
    applications,
    overrides,
    demoVendorId: vendorId,
    apiLive: true,
  };
}

/* ------------------------------------------------------------------ */
/*  Local (demo) state + reducer — also the optimistic layer in live   */
/*  mode. Transitions mirror the server rules in docs/DATA_MODEL.md.  */
/* ------------------------------------------------------------------ */

const seedState = () => ({
  settings: SEED_SETTINGS,
  organizers: SEED_ORGANIZERS,
  currentOrganizerId: SEED_ORGANIZERS[0].id,
  events: SEED_EVENTS, // includes seed events; created ones get appended
  layouts: {}, // only user-created ground plans; seeds come from JSON
  applications: SEED_APPLICATIONS,
  overrides: {}, // { [eventId]: { [stallId]: "booked" } }
  demoVendorId: null,
  currentUser: null,
  apiLive: false,
});

const layoutOf = (state, eventId) =>
  state.layouts[eventId] || SEED_LAYOUTS[eventId] || null;

const patchById = (list, id, patch) =>
  list.map((item) => (item.id === id ? { ...item, ...patch } : item));

const bookStall = (overrides, eventId, stallId) => ({
  ...overrides,
  [eventId]: { ...(overrides[eventId] || {}), [stallId]: "booked" },
});

/** Replace the item matching `matchId` (or an _id match), else prepend. */
const upsertById = (list, item, matchId) => {
  const exists = list.some(
    (x) => x.id === matchId || (item._id && x._id === item._id) || x.id === item.id
  );
  return exists
    ? list.map((x) =>
        x.id === matchId || (item._id && x._id === item._id) || x.id === item.id ? item : x
      )
    : [item, ...list];
};

function reducer(state, action) {
  switch (action.type) {
    case "hydrate":
      return action.payload?.applications ? action.payload : state;
    case "hydrateApi":
      return action.payload ? { ...seedState(), ...action.payload } : state;
    case "reset":
      return seedState();

    /* --------- server reconciliation (live mode) --------- */
    case "replaceApplication":
      return {
        ...state,
        applications: upsertById(state.applications, action.app, action.oldId),
      };
    case "patchApplication":
      return {
        ...state,
        applications: upsertById(state.applications, action.app, action.app.id),
      };
    case "syncAvailability":
      return {
        ...state,
        overrides: { ...state.overrides, [action.eventId]: action.booked },
      };
    case "replaceOrganizer": {
      const organizers = upsertById(state.organizers, action.organizer, action.oldId);
      return {
        ...state,
        organizers,
        currentOrganizerId:
          state.currentOrganizerId === action.oldId
            ? action.organizer.id
            : state.currentOrganizerId,
      };
    }
    case "patchOrganizer":
      return {
        ...state,
        organizers: upsertById(state.organizers, action.organizer, action.organizer.id),
      };
    case "replaceEvent": {
      const { oldId, event, layout } = action;
      const layouts = { ...state.layouts };
      const overrides = { ...state.overrides };
      if (oldId !== event.id) {
        if (layouts[oldId]) {
          layouts[event.id] = layouts[oldId];
          delete layouts[oldId];
        }
        if (overrides[oldId]) {
          overrides[event.id] = overrides[oldId];
          delete overrides[oldId];
        }
      }
      if (layout) layouts[event.id] = layout;
      return {
        ...state,
        events: upsertById(state.events, event, oldId),
        layouts,
        overrides,
        applications:
          oldId === event.id
            ? state.applications
            : state.applications.map((a) =>
                a.eventId === oldId ? { ...a, eventId: event.id } : a
              ),
      };
    }
    case "patchEvent": {
      const layouts = action.event.layout
        ? { ...state.layouts, [action.event.id]: action.event.layout }
        : state.layouts;
      return {
        ...state,
        events: upsertById(state.events, action.event, action.event.id),
        layouts,
      };
    }
    case "setSettings":
      return { ...state, settings: action.settings };
    case "setUser":
      return {
        ...state,
        currentUser: action.user,
        currentOrganizerId: action.user?.organizerId || state.currentOrganizerId,
      };

    /* ---------------- vendor flow ---------------- */
    case "submit":
      return { ...state, applications: [action.app, ...state.applications] };
    case "approve": {
      const app = state.applications.find((a) => a.id === action.id);
      if (!app || app.status !== "pending") return state;
      const layout = layoutOf(state, app.eventId);
      const hit = allocate(app.preferences, layout, {
        booked: state.overrides[app.eventId],
      });
      return {
        ...state,
        applications: patchById(
          state.applications,
          app.id,
          hit
            ? { status: "approved", allottedStallId: hit }
            : { status: "offer" }
        ),
        overrides: hit
          ? bookStall(state.overrides, app.eventId, hit)
          : state.overrides,
      };
    }
    case "reject": {
      const app = state.applications.find((a) => a.id === action.id);
      if (!app || app.status !== "pending") return state;
      return {
        ...state,
        applications: patchById(state.applications, app.id, { status: "rejected" }),
      };
    }
    case "pickAlt": {
      const app = state.applications.find((a) => a.id === action.id);
      if (!app || app.status !== "offer") return state;
      const layout = layoutOf(state, app.eventId);
      const map = statusMap(layout, { booked: state.overrides[app.eventId] });
      if (map[action.stallId] !== "available") return state;
      return {
        ...state,
        applications: patchById(state.applications, app.id, {
          status: "approved",
          allottedStallId: action.stallId,
        }),
        overrides: bookStall(state.overrides, app.eventId, action.stallId),
      };
    }

    /* ---------------- organizer flow ---------------- */
    case "registerOrganizer":
      return {
        ...state,
        organizers: [...state.organizers, action.organizer],
        currentOrganizerId: action.organizer.id,
      };
    case "setCurrentOrganizer":
      return { ...state, currentOrganizerId: action.id };
    case "createEvent":
      return {
        ...state,
        events: [...state.events, action.event],
        layouts: { ...state.layouts, [action.event.id]: action.layout },
        organizers: state.organizers.map((o) =>
          o.id === action.event.organizerId
            ? { ...o, eventsHosted: o.eventsHosted + 1 }
            : o
        ),
      };

    /* ---------------- admin flow ---------------- */
    case "saveSettings":
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case "toggleOrganizer":
      return {
        ...state,
        organizers: patchById(state.organizers, action.id, {
          status:
            state.organizers.find((o) => o.id === action.id)?.status === "active"
              ? "suspended"
              : "active",
        }),
      };
    case "toggleVerifyOrganizer":
      return {
        ...state,
        organizers: state.organizers.map((o) =>
          o.id === action.id ? { ...o, verified: !o.verified } : o
        ),
      };
    case "toggleEventPublished":
      return {
        ...state,
        events: state.events.map((e) =>
          e.id === action.id ? { ...e, published: !e.published } : e
        ),
      };
    case "toggleEventFeatured":
      return {
        ...state,
        events: state.events.map((e) =>
          e.id === action.id ? { ...e, featured: !e.featured } : e
        ),
      };
    default:
      return state;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedState);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** Load live state from the API. Throws when the API/DB is unavailable. */
  const loadApi = useMemo(
    () => async () => {
      const data = await fetchJson("/api/bootstrap", { timeout: 8000 });
      if (!data?.events?.length) throw new Error("API returned no events (unseeded?)");

      // Who is signed in? (cookie session — nulls when signed out)
      const me = await fetchJson("/api/auth/me", { timeout: 8000 }).catch(() => ({
        user: null,
        organizer: null,
      }));

      // Drafts/unpublished events only show up in the admin list — merge it
      // in for signed-in admins.
      let allEvents = null;
      if (me?.user?.role === "admin") {
        try {
          const admin = await fetchJson("/api/admin/events", { timeout: 8000 });
          allEvents = admin?.events || null;
        } catch {
          /* bootstrap events alone are enough for the public UI */
        }
      }

      const payload = apiStateFromBootstrap(data, allEvents);
      payload.currentUser = me?.user || null;
      if (me?.organizer?.id) payload.currentOrganizerId = me.organizer.id;
      else if (me?.user?.organizerId) payload.currentOrganizerId = me.user.organizerId;
      if (!payload) throw new Error("Could not map API state");
      dispatch({ type: "hydrateApi", payload });
      try {
        window.localStorage.removeItem(KEY);
      } catch {}
      return true;
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadApi();
      } catch {
        // Demo fallback: previous localStorage state, else the JSON seed.
        try {
          const raw = window.localStorage.getItem(KEY);
          if (raw) dispatch({ type: "hydrate", payload: JSON.parse(raw) });
        } catch {
          /* corrupted storage → keep seed */
        }
      }
      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadApi]);

  // Persist only in demo mode; live mode's source of truth is the API.
  useEffect(() => {
    if (!hydrated || state.apiLive) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full → non-fatal for a demo */
    }
  }, [state, hydrated]);

  const actions = useMemo(() => {
    const isLive = () => !!stateRef.current.apiLive;
    const warn = (what, err) =>
      console.warn(`[store] ${what} API sync failed — kept local copy:`, err?.message || err);

    const syncAvailability = (eventId, availability) => {
      if (!eventId || !availability?.statuses) return;
      dispatch({
        type: "syncAvailability",
        eventId,
        booked: bookedFromAvailability(availability),
      });
    };
    const reconcileApplication = (dto, eventId) => {
      const app = normalizeApplication(dto, {
        vendorId: stateRef.current.demoVendorId,
        events: stateRef.current.events,
      });
      dispatch({ type: "patchApplication", app });
      return app;
    };

    return {
      /* ---------------- vendor ---------------- */
      submit: (app) => {
        dispatch({ type: "submit", app });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson("/api/applications", {
              method: "POST",
              body: {
                eventSlug: app.eventId,
                businessName: app.businessName,
                vendorName: app.vendorName,
                email: app.email,
                phone: app.phone,
                category: app.category,
                setup: app.setup,
                note: app.note,
                preferences: app.preferences,
              },
            });
            const server = normalizeApplication(data.application, {
              vendorId: stateRef.current.demoVendorId,
              events: stateRef.current.events,
            });
            dispatch({
              type: "replaceApplication",
              oldId: app.id,
              app: { ...server, mine: true },
            });
          } catch (err) {
            warn("submit", err);
          }
        })();
      },
      pickAlt: (id, stallId) => {
        const before = stateRef.current.applications.find((a) => a.id === id);
        dispatch({ type: "pickAlt", id, stallId });
        if (!isLive() || !before) return;
        (async () => {
          try {
            const data = await fetchJson(
              `/api/applications/${encodeURIComponent(id)}/choose-stall`,
              { method: "POST", body: { stallId } }
            );
            reconcileApplication(data.application, before.eventId);
            syncAvailability(before.eventId, data.availability);
          } catch (err) {
            warn("choose-stall", err);
          }
        })();
      },

      /* ---------------- organizer ---------------- */
      approve: (id) => {
        const before = stateRef.current.applications.find((a) => a.id === id);
        dispatch({ type: "approve", id });
        if (!isLive() || !before) return;
        (async () => {
          try {
            const data = await fetchJson(
              `/api/applications/${encodeURIComponent(id)}/approve`,
              { method: "POST", body: {} }
            );
            reconcileApplication(data.application, before.eventId);
            syncAvailability(before.eventId, data.availability);
          } catch (err) {
            warn("approve", err);
          }
        })();
      },
      reject: (id) => {
        const before = stateRef.current.applications.find((a) => a.id === id);
        dispatch({ type: "reject", id });
        if (!isLive() || !before) return;
        (async () => {
          try {
            const data = await fetchJson(
              `/api/applications/${encodeURIComponent(id)}/reject`,
              { method: "POST", body: {} }
            );
            reconcileApplication(data.application, before.eventId);
          } catch (err) {
            warn("reject", err);
          }
        })();
      },
      registerOrganizer: (organizer) => {
        // `password` (from the sign-up form) is used once to create the
        // account in live mode and never stored in state/localStorage.
        const { password, ...safeOrganizer } = organizer;
        dispatch({ type: "registerOrganizer", organizer: safeOrganizer });
        if (!isLive()) return;
        (async () => {
          try {
            const me = stateRef.current.currentUser;
            if (!me) {
              if (!password) {
                warn("registerOrganizer", new Error("Create an account with a password first"));
                return;
              }
              const data = await fetchJson("/api/auth/register", {
                method: "POST",
                body: {
                  role: "organizer",
                  name: organizer.contact || organizer.name,
                  email: organizer.email,
                  password,
                  phone: organizer.phone,
                },
              });
              dispatch({ type: "setUser", user: data.user });
            } else if (me.role !== "organizer") {
              warn(
                "registerOrganizer",
                new Error("Sign in with an organizer account to create a profile")
              );
              return;
            }
            const data = await fetchJson("/api/organizers/register", {
              method: "POST",
              body: {
                name: organizer.name,
                contact: organizer.contact,
                email: organizer.email,
                phone: organizer.phone,
                city: organizer.city,
                about: organizer.about,
              },
            });
            dispatch({
              type: "replaceOrganizer",
              oldId: organizer.id,
              organizer: data.organizer,
            });
            try {
              const fresh = await fetchJson("/api/auth/me");
              if (fresh?.user) dispatch({ type: "setUser", user: fresh.user });
            } catch {}
          } catch (err) {
            warn("registerOrganizer", err);
          }
        })();
      },
      setCurrentOrganizer: (id) => {
        const s = stateRef.current;
        // Live mode: an organizer can only ever act as themselves (RBAC);
        // the identity switcher is a demo-mode convenience.
        if (s.apiLive && s.currentUser?.organizerId && id !== s.currentUser.organizerId)
          return;
        dispatch({ type: "setCurrentOrganizer", id });
      },
      createEvent: (event, layout) => {
        dispatch({ type: "createEvent", event, layout });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson("/api/events", {
              method: "POST",
              body: {
                name: event.name,
                tagline: event.tagline,
                category: event.category,
                city: event.city,
                venue: event.venue,
                address: event.address,
                startDate: event.startDate,
                endDate: event.endDate,
                gatesOpen: event.gatesOpen,
                image: event.image,
                accent: event.accent,
                footfall: event.footfall,
                categories: event.categories,
                about: event.about,
                attractions: event.attractions,
                perks: event.perks,
                published: event.published,
                layout,
              },
            });
            const { event: serverEvent, layout: serverLayout } = splitEvent(data.event);
            dispatch({
              type: "replaceEvent",
              oldId: event.id,
              event: serverEvent,
              layout: serverLayout || layout,
            });
          } catch (err) {
            warn("createEvent", err);
          }
        })();
      },

      /* ---------------- admin ---------------- */
      saveSettings: (patch) => {
        const prev = stateRef.current.settings;
        dispatch({ type: "saveSettings", patch });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson("/api/admin/settings", {
              method: "PATCH",
              body: patch,
            });
            dispatch({ type: "setSettings", settings: data.settings });
          } catch (err) {
            warn("saveSettings", err);
            dispatch({ type: "setSettings", settings: prev });
          }
        })();
      },
      toggleOrganizer: (id) => {
        const cur = stateRef.current.organizers.find((o) => o.id === id);
        const target = cur?.status === "active" ? "suspended" : "active";
        dispatch({ type: "toggleOrganizer", id });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson(`/api/admin/organizers/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: { status: target },
            });
            dispatch({ type: "patchOrganizer", organizer: data.organizer });
          } catch (err) {
            warn("toggleOrganizer", err);
            dispatch({ type: "toggleOrganizer", id }); // revert optimistic flip
          }
        })();
      },
      toggleVerifyOrganizer: (id) => {
        const cur = stateRef.current.organizers.find((o) => o.id === id);
        const target = !(cur?.verified);
        dispatch({ type: "toggleVerifyOrganizer", id });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson(`/api/admin/organizers/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: { verified: target },
            });
            dispatch({ type: "patchOrganizer", organizer: data.organizer });
          } catch (err) {
            warn("toggleVerifyOrganizer", err);
            dispatch({ type: "toggleVerifyOrganizer", id }); // revert
          }
        })();
      },
      toggleEventPublished: (id) => {
        const cur = stateRef.current.events.find((e) => e.id === id);
        const target = !(cur?.published);
        dispatch({ type: "toggleEventPublished", id });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson(`/api/admin/events/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: { published: target },
            });
            dispatch({ type: "patchEvent", event: data.event });
          } catch (err) {
            warn("toggleEventPublished", err);
            dispatch({ type: "toggleEventPublished", id }); // revert
          }
        })();
      },
      toggleEventFeatured: (id) => {
        const cur = stateRef.current.events.find((e) => e.id === id);
        const target = !(cur?.featured);
        dispatch({ type: "toggleEventFeatured", id });
        if (!isLive()) return;
        (async () => {
          try {
            const data = await fetchJson(`/api/admin/events/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: { featured: target },
            });
            dispatch({ type: "patchEvent", event: data.event });
          } catch (err) {
            warn("toggleEventFeatured", err);
            dispatch({ type: "toggleEventFeatured", id }); // revert
          }
        })();
      },

      /* ---------------- auth (session cookie) ---------------- */
      login: async (email, password) => {
        const data = await fetchJson("/api/auth/login", {
          method: "POST",
          body: { email, password },
        });
        dispatch({ type: "setUser", user: data.user });
        // Reload role-scoped state (bootstrap scopes data per caller role).
        await loadApi().catch(() => {});
        return data.user;
      },
      register: async (payload) => {
        const data = await fetchJson("/api/auth/register", {
          method: "POST",
          body: payload,
        });
        dispatch({ type: "setUser", user: data.user });
        await loadApi().catch(() => {});
        return data.user;
      },
      logout: async () => {
        try {
          await fetchJson("/api/auth/logout", { method: "POST", body: {} });
        } catch {}
        dispatch({ type: "setUser", user: null });
        if (stateRef.current.apiLive) loadApi().catch(() => {});
      },

      reset: () => {
        try {
          window.localStorage.removeItem(KEY);
        } catch {}
        if (stateRef.current.apiLive) {
          // Live mode: reload authoritative state from the API.
          loadApi().catch(() => dispatch({ type: "reset" }));
        } else {
          dispatch({ type: "reset" });
        }
      },
    };
  }, [loadApi]);

  const value = useMemo(
    () => ({ ...state, hydrated, ...actions }),
    [state, hydrated, actions]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/* ---------------------- memoized selectors ---------------------- */

export function useEventById(id) {
  const { events } = useStore();
  return useMemo(() => events.find((e) => e.id === id) || null, [events, id]);
}

export function useLayout(eventId) {
  const { layouts } = useStore();
  return useMemo(
    () => layouts[eventId] || SEED_LAYOUTS[eventId] || null,
    [layouts, eventId]
  );
}

/** Published events whose organizer isn't suspended — featured first, then soonest. */
export function usePublicEvents() {
  const { events, organizers } = useStore();
  return useMemo(() => {
    const live = events.filter((e) => {
      if (e.published === false) return false;
      const org = organizers.find((o) => o.id === e.organizerId);
      return !org || org.status === "active";
    });
    return [...live].sort(
      (a, b) =>
        (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
        a.startDate.localeCompare(b.startDate)
    );
  }, [events, organizers]);
}

export function useCurrentOrganizer() {
  const { organizers, currentOrganizerId } = useStore();
  return useMemo(
    () => organizers.find((o) => o.id === currentOrganizerId) || null,
    [organizers, currentOrganizerId]
  );
}

/** Derived, memoized board for one event: statuses + zone stats + applications. */
export function useEventBoard(eventId) {
  const { overrides, applications, layouts } = useStore();
  const layout = layouts[eventId] || SEED_LAYOUTS[eventId] || null;
  const ov = overrides[eventId];
  const statuses = useMemo(
    () => statusMap(layout, { booked: ov }),
    [layout, ov]
  );
  const stats = useMemo(
    () => eventStats(layout, { booked: ov }),
    [layout, ov]
  );
  const apps = useMemo(
    () => applications.filter((a) => a.eventId === eventId),
    [applications, eventId]
  );
  return { layout, statuses, stats, apps };
}
