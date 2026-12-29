"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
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
 * Frontend-only demo store (v2).
 * Seed data lives in JSON files; every mutation — registrations, events,
 * ground layouts, applications, admin settings — layers on top and persists
 * to localStorage. Replace the dispatch calls with API calls when wiring a
 * real backend; the UI won't change.
 */

const KEY = "bme-state-v2";

const seedState = () => ({
  settings: SEED_SETTINGS,
  organizers: SEED_ORGANIZERS,
  currentOrganizerId: SEED_ORGANIZERS[0].id,
  events: SEED_EVENTS, // includes seed events; created ones get appended
  layouts: {}, // only user-created ground plans; seeds come from JSON
  applications: SEED_APPLICATIONS,
  overrides: {}, // { [eventId]: { [stallId]: "booked" } }
});

const layoutOf = (state, eventId) =>
  state.layouts[eventId] || SEED_LAYOUTS[eventId] || null;

const patchById = (list, id, patch) =>
  list.map((item) => (item.id === id ? { ...item, ...patch } : item));

const bookStall = (overrides, eventId, stallId) => ({
  ...overrides,
  [eventId]: { ...(overrides[eventId] || {}), [stallId]: "booked" },
});

function reducer(state, action) {
  switch (action.type) {
    case "hydrate":
      return action.payload?.applications ? action.payload : state;
    case "reset":
      return seedState();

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

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) dispatch({ type: "hydrate", payload: JSON.parse(raw) });
    } catch {
      /* corrupted storage → keep seed */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full → non-fatal for a demo */
    }
  }, [state, hydrated]);

  const actions = useMemo(
    () => ({
      // vendor
      submit: (app) => dispatch({ type: "submit", app }),
      approve: (id) => dispatch({ type: "approve", id }),
      reject: (id) => dispatch({ type: "reject", id }),
      pickAlt: (id, stallId) => dispatch({ type: "pickAlt", id, stallId }),
      // organizer
      registerOrganizer: (organizer) => dispatch({ type: "registerOrganizer", organizer }),
      setCurrentOrganizer: (id) => dispatch({ type: "setCurrentOrganizer", id }),
      createEvent: (event, layout) => dispatch({ type: "createEvent", event, layout }),
      // admin
      saveSettings: (patch) => dispatch({ type: "saveSettings", patch }),
      toggleOrganizer: (id) => dispatch({ type: "toggleOrganizer", id }),
      toggleVerifyOrganizer: (id) => dispatch({ type: "toggleVerifyOrganizer", id }),
      toggleEventPublished: (id) => dispatch({ type: "toggleEventPublished", id }),
      toggleEventFeatured: (id) => dispatch({ type: "toggleEventFeatured", id }),
      reset: () => {
        try {
          window.localStorage.removeItem(KEY);
        } catch {}
        dispatch({ type: "reset" });
      },
    }),
    []
  );

  const value = useMemo(() => ({ ...state, hydrated, ...actions }), [state, hydrated, actions]);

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
