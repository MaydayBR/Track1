# Recommended Tech Stack — FleetCommand (1-Day Hackathon)

This doc defines the recommended tools and libraries for the project given: **single-day hackathon**, **simplicity-first**, **UI-focused (Track #1)**, and existing **TypeScript types + normalization** in `types/` and mock data in `data/`.

---

## Principles

- **Minimal surface area:** Fewer dependencies and concepts = faster debugging and demos.
- **Use what you have:** Build on `normalizeRawFeed`, canonical types, and `mockMissionState`; don’t replace them.
- **Logging is first-class:** Structured console logging with prefixes; no extra logging framework.
- **No over-engineering:** Skip ORM, codegen, and production-grade infra unless the hackathon explicitly needs it.

---

## Frontend (Presentation Layer)

| Tool | Role | Why |
|------|------|-----|
| **React 18** | UI components, hooks | Standard, well-known; no need for a different framework. [React Docs](https://react.dev/) |
| **Vite** | Build + dev server | Fast HMR and simple config. [Vite Guide](https://vitejs.dev/guide/) |
| **TypeScript** | Types | You already use it in `types/`; keep the app typed. [TS Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) |
| **Tailwind CSS** | Styling | Utility-first, quick to style panels (map, timeline, Fleet Commander) without writing much CSS. [Tailwind Docs](https://tailwindcss.com/docs) |

- **State:** Prefer `useState`/`useReducer` and React Context for shared state (e.g. selected event, current explanation). Avoid Redux or other heavy state libs unless you hit a clear need.
- **Data flow:** UI consumes only **normalized** data (`NormalizedMissionState`); feed it from `normalizeRawFeed(mockMissionState)` or a thin adapter. No raw schema in components.

---

## Map (Mission Map Panel)

| Option | When to use | Notes |
|--------|-------------|--------|
| **Leaflet** | You want a real map with tiles (e.g. OpenStreetMap) and minimal API surface. | Simple API, good for markers, polylines, polygons. [Leaflet Reference](https://leafletjs.com/reference.html) |
| **SVG or Canvas** | You want zero tile/API setup and only need ownship, route, waypoints, contacts, zones. | Fits 1-day scope: one viewport, project lat/lon to x/y. No basemap. |

**Recommendation:** Start with **Leaflet** if you want a “real map” feel quickly; use **SVG** if you prefer full control and no tile keys or network. Avoid MapLibre/Mapbox for the hackathon unless you already use them—they add setup and concepts.

---

## Backend / API

- **For MVP:** You may not need a server. Run a single Vite app that reads `mockMissionState`, runs `normalizeRawFeed`, and drives the three panels. Explanation text can be hardcoded or derived from `DecisionEpisode` in the normalized state.
- **If you add an API:** Use a **minimal Express** app (one or two routes, e.g. `GET /mission-state`, `POST /explain`). No ORM, no DB, unless the hackathon explicitly requires persistence. [Express 5 API](https://expressjs.com/en/5x/api.html)

---

## Data & Types

- **Canonical types:** In `types/canonical.tsx` (or equivalent). Use them everywhere in the UI.
- **Normalization:** `normalizeRawFeed(raw: unknown) => NormalizedMissionState` in `types/normalize.tsx`. All raw input (mock or future live data) goes through this.
- **Mock data:** `data/mockMissionState.ts`. Shape can be “raw-like”; normalization turns it into `NormalizedMissionState`.
- **No ORM or DB** for the 1-day scope unless you’re told otherwise.

---

## Logging

- **Tool:** Plain **`console.log`** and **`console.error`** with a **consistent prefix** so you can filter in devtools (e.g. `[FleetCommand:Normalize]`, `[FleetCommand:Map]`, `[API:explain]`).
- **What to log:** Entry/exit of non-trivial functions, key state (IDs, counts, selected event), and every caught error with context (where, what input). Avoid logging huge objects.
- **No extra libs:** No Winston, Pino, etc. for the hackathon—structured prefixes are enough.

---

## Icons & Small UI

- **Lucide React** is a good default: one dependency, clear icons, tree-shaken. [Lucide](https://lucide.dev/guide/packages/lucide-react)  
- Optional: use Tailwind’s built-in styles only and skip icons if you want to cut dependencies further.

---

## What to Avoid (for 1-day scope)

- **Orval / OpenAPI codegen** — Adds setup and indirection; call fetch or a tiny client by hand.
- **Drizzle / Prisma / DB** — Not needed for a UI-only demo with mock data.
- **MapLibre / Mapbox** — Heavier than Leaflet; only add if you need vector tiles or already have a pipeline.
- **WebSocket / replay pipeline** — Unless the hackathon provides or requires it; mock + normalization is enough for the UI.
- **Heavy state (Redux, Zustand, Jotai)** — Prefer React state + context until you feel the pain.
- **E2E/playwright** — Manual click-through is enough for a one-day demo.

---

## Run Commands (when you have a project)

Typical setup:

```bash
# Frontend (Vite)
npm run dev   # or pnpm dev / yarn dev

# Backend (only if you added Express)
npm run dev:server   # or similar
```

If you use a monorepo, reference the actual scripts in `package.json` or `Docs/project_structure.md`.

---

## Summary Table

| Layer | Recommended | Avoid for 1-day |
|-------|-------------|------------------|
| **UI** | React, Vite, TypeScript, Tailwind | Extra state libs, different framework |
| **Map** | Leaflet or SVG/Canvas | MapLibre, Mapbox, 3D |
| **API** | None or minimal Express | ORM, DB, codegen |
| **Data** | `types/` + `normalizeRawFeed` + mock | Raw schema in UI, new type system |
| **Logging** | `console` + prefixes | Winston, Pino, etc. |
| **Icons** | Lucide React (optional) | Heavy icon sets or custom SVG pipeline |

This stack keeps the focus on the three panels (Mission Map, Event Timeline, Fleet Commander), normalization, and clear logging so you can ship and debug quickly in one day.
