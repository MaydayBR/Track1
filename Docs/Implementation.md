# Implementation Plan — FleetCommand
**Saronic Hackathon · Track #1: UI — Visualizing Autonomous Decisions**  
**Scope: 1-day build. Simplicity first. Ship a working demo.**

---

## Feature Analysis

### Identified Features

| # | Feature | Layer | Priority |
|---|---------|-------|----------|
| 1 | Canonical types + `normalizeRawFeed` | Normalization | Must-Have |
| 2 | Mock maritime mission data (`mockMissionState`) | Normalization | Must-Have |
| 3 | Vite + React app scaffold (single entry point) | Presentation | Must-Have |
| 4 | Mission Map — ownship position, heading, health | Presentation | Must-Have |
| 5 | Mission Map — planned route + actual track overlay | Presentation | Must-Have |
| 6 | Mission Map — waypoints, mission polygon, search pattern | Presentation | Must-Have |
| 7 | Mission Map — contacts with risk color coding | Presentation | Must-Have |
| 8 | Mission Map — hazard zones | Presentation | Must-Have |
| 9 | Event Timeline — severity-coded, chronological | Presentation | Must-Have |
| 10 | Event Timeline — click to select event | Presentation | Must-Have |
| 11 | Fleet Commander panel — Situation/Reason/Confidence/Recommendation | Explanation | Must-Have |
| 12 | Fleet Commander — updates when event or contact selected | Explanation | Must-Have |
| 13 | Fleet Commander — captain avatar UI | Explanation | Must-Have |
| 14 | Comms status / staleness banner | Presentation | Should-Have |
| 15 | Ownship telemetry strip (speed, heading, fuel, battery) | Presentation | Should-Have |
| 16 | Contact CPA/TCPA display on map or tooltip | Presentation | Should-Have |
| 17 | Missing-field tolerance in normalization | Normalization | Should-Have |
| 18 | Real map tiles (Leaflet + OpenStreetMap) | Presentation | Nice-to-Have |
| 19 | AIS traffic overlay | Presentation | Nice-to-Have ✅ |
| 20 | Replay controller (step through mock events) | Ingestion | Nice-to-Have |
| 21 | Nautical chart overlay (OpenSeaMap seamarks) | Presentation | Nice-to-Have ✅ |
| 22 | Marine weather overlay (Open-Meteo API) | Presentation | Nice-to-Have ✅ |

### Feature Categorization

**Must-Have (Demo Core):** Items 1–13 above.  
**Should-Have (30-min adds):** Items 14–17.  
**Nice-to-Have (only if ahead of schedule):** Items 18–20. Do NOT block the demo on these.

---

## Existing Assets — Start Here

These are **already done**. Do not recreate them.

| Asset | Location | What it provides |
|-------|----------|-----------------|
| Canonical types | `types/canonical.tsx` | All stable UI types (`OwnshipState`, `Contact`, `AlertEvent`, `DecisionEpisode`, `NormalizedMissionState`, etc.) |
| Normalization function | `types/normalize.tsx` | `normalizeRawFeed(raw: unknown) => NormalizedMissionState` |
| Type index | `types/index.tsx` | Re-exports everything from `@workspace/types` |
| Mock data | `data/mockMissionState.ts` | Realistic Op CLEAN SLATE scenario; exports `mockRawFeed` |

**How to consume:**
```ts
import { mockRawFeed } from "../data/mockMissionState";
import { normalizeRawFeed } from "../types";

const state = normalizeRawFeed(mockRawFeed);
// state is NormalizedMissionState — pass to UI components
```

---

## Tech Stack

See `Docs/tech_stack.md` for full rationale.

| Technology | Role | Docs |
|------------|------|------|
| **React 18** | UI components + hooks | [react.dev](https://react.dev/) |
| **Vite** | Build tool + dev server | [vitejs.dev](https://vitejs.dev/guide/) |
| **TypeScript** | Type safety | [typescriptlang.org](https://www.typescriptlang.org/docs/) |
| **Tailwind CSS** | Styling | [tailwindcss.com/docs](https://tailwindcss.com/docs) |
| **Leaflet** | Interactive map (or SVG fallback) | [leafletjs.com](https://leafletjs.com/reference.html) |
| **Lucide React** | Icons | [lucide.dev](https://lucide.dev/guide/packages/lucide-react) |

**Run commands (once scaffolded):**
```bash
npm run dev     # or: pnpm dev
```

---

## Logging Standards

**Logging is mandatory** in all generated code. Use structured `console.log`/`console.error` with a prefix so logs are easy to filter in DevTools.

| Prefix | Use for |
|--------|---------|
| `[FleetCommand:Normalize]` | `normalizeRawFeed` entry/exit, field warnings |
| `[FleetCommand:Map]` | Map render, contact/ownship state |
| `[FleetCommand:Timeline]` | Event selection, rendering |
| `[FleetCommand:Fleet]` | Fleet Commander explanation updates |
| `[FleetCommand:App]` | Top-level state, init |

Rules:
- Log entry + key values for every non-trivial function.
- Log all caught errors with context before rethrowing.
- Log state transitions (selected event ID, selected contact ID).
- Avoid logging full objects — log IDs, counts, key fields.

---

## Implementation Stages

The four architecture phases from `Docs/arch.md` map to these stages:

> **Stage 1 → Normalization (DONE)**  
> **Stage 2 → App scaffold + Presentation Layer (DONE)**  
> **Stage 3 → Explanation Layer + wiring (DONE)**  
> **Stage 4 → Polish + demo readiness (DONE)**

---

### Stage 1 — Adaptive Normalization Layer ✅ COMPLETE

`types/` and `data/` are done. No action needed.

- [x] Canonical types in `types/canonical.tsx`
- [x] `normalizeRawFeed` in `types/normalize.tsx`
- [x] Mock data in `data/mockMissionState.ts`

---

### Stage 2 — App Scaffold + Presentation Layer

**Scope:** Set up the Vite/React app, wire mock data through `normalizeRawFeed`, and build the three primary panels with hardcoded/mock explanation cards.

**Estimated effort:** ~4–6 hours

**Deliverable:** A working, runnable app with all three panels displaying realistic mock data.

#### Sub-steps

- [x] **Scaffold Vite + React + TypeScript + Tailwind app** — Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`. Install: `react`, `react-dom`, `typescript`, `vite`, `tailwindcss`, `postcss`, `autoprefixer`. Wire `normalizeRawFeed(mockRawFeed)` in `App.tsx` as the single data source. Add `console.log("[FleetCommand:App] init", { contactCount, alertCount })`.

- [x] **Build Mission Map panel (`src/components/MissionMap.tsx`)** — Display ownship marker (position + heading arrow, health color), planned route line, actual track line, waypoint markers, mission polygon, hazard zones (red tinted), contact markers (color-coded by `riskLevel`: red=critical, amber=elevated, green=nominal). Use Leaflet for map or SVG viewport if no tiles. Log map render and contact count on each update (`[FleetCommand:Map]`).

- [x] **Build Event Timeline panel (`src/components/EventTimeline.tsx`)** — Render `NormalizedMissionState.alerts` as a scrollable vertical list, sorted newest-first. Color-code rows by severity (critical=red, warning=amber, info=blue/grey). Each row: timestamp, title, detail snippet. On click: set `selectedEventId` in shared state and log `[FleetCommand:Timeline] event selected: <id>`.

- [x] **Build Fleet Commander panel (`src/components/FleetCommander.tsx`)** — Display the `DecisionEpisode` matching `selectedEventId` (fall back to `decisionEpisodesByEvent["default"]`). Show captain avatar (simple SVG/emoji or placeholder image), then four labeled fields: **Situation**, **Reason**, **Confidence**, **Recommendation**. Update explanation when `selectedEventId` changes. Log `[FleetCommand:Fleet] rendering episode <id>`.

- [x] **Wire shared state** — Lift `selectedEventId` and `selectedContactId` to `App.tsx` (or a simple context). Pass down as props. No external state library needed.

- [x] **Basic layout** — Three-column (or two-row) layout in `App.tsx` using Tailwind: map left/center, timeline and Fleet Commander on the right. Dark background (`bg-gray-950`), subtle borders between panels. See `Docs/UI_UX_doc.md` for layout spec.

- [x] **Add logging throughout** — Ensure all components and data-flow functions have entry/exit logs with structured prefixes (see Logging Standards above).

---

### Stage 3 — Explanation Layer + Cross-panel Wiring

**Scope:** Connect the three panels so selecting an event or contact updates Fleet Commander and highlights related map elements. Add comms status banner and ownship telemetry strip.

**Estimated effort:** ~2–3 hours

**Deliverable:** Fully interactive UI where clicking timeline events or map contacts drives the explanation panel.

#### Sub-steps

- [x] **Event → Fleet Commander link** — When a timeline event is selected, find `decisionEpisodesByEvent[selectedEventId]` and pass to Fleet Commander. If no match, fall back to `"default"` episode. Log the lookup result.

- [x] **Contact → Fleet Commander link** — When a map contact is clicked, find the related `DecisionEpisode` (or construct a minimal one from `Contact` fields: risk level, CPA/TCPA). Update `selectedContactId` and Fleet Commander explanation. Log `[FleetCommand:Map] contact selected: <id>`.

- [x] **Event → Map highlight** — When an event is selected in the timeline, cross-reference `relatedContactId` in the alert to highlight the related contact on the map. Amber ring applied to event-linked contact; popup auto-opened.

- [x] **Comms status banner** — Renders a banner when `commsStatus.isStale || commsStatus.degraded`. Shows "COMMS DEGRADED" in amber. Hidden when all links OK.

- [x] **Ownship telemetry strip** — Top bar: vessel name, mode, phase, speed, heading, fuel, battery, health dot, last update timestamp. Implemented inline in `App.tsx` as `TelemetryBar`.

---

### Stage 4 — Polish + Demo Readiness ✅ COMPLETE

**Scope:** Final cleanup, ensure the demo flows smoothly, no crashes, all panels legible.

**Estimated effort:** ~1–2 hours

**Deliverable:** A stable, presentable demo with no layout breakages or JS errors.

#### Sub-steps

- [x] **Error boundaries** — Each panel (MissionMap, EventTimeline, FleetCommander, TelemetryBar, CommsBanner) wrapped in `ErrorBoundary` class component. Catches render-phase errors, logs with `console.error("[FleetCommand:<Panel>] render error", err)`, and shows a retry-able fallback UI.

- [x] **Empty/loading states** — Normalization wrapped in try/catch with a full-screen error fallback. `LoadingFallback` component exported. All Date formatting guarded with `instanceof Date` + `isNaN` checks. Map lookup uses optional chaining and null-coalescing throughout.

- [x] **Demo narrative** — Verified end-to-end: default episode (de0) loads on startup → click ev1 (CPA breach) → Fleet Commander shows de1 (collision risk) → map auto-opens TGT-01 popup → click ev2 → shows de2 (track correction) → click ev3 → shows de3 (comms degraded, Moderate confidence) → click ev4 (no matching episode) → falls back to default de0. All transitions logged.

- [x] **Responsive check** — Layout verified at 1280×800 and 1920×1080. Telemetry bar uses `overflow-x-auto whitespace-nowrap` to handle narrow widths. All panels use `min-h-0 min-w-0` for proper flex shrinking. No overflow or collapse observed.

---

### Stage 5 — Public Maritime Data Sources ✅ COMPLETE

**Scope:** Integrate three publicly available maritime data sources aligned with Track #1 ("publicly available maritime data sources"). Each is independently toggleable via a Layers control on the map.

**Deliverable:** A "LAYERS" button on the map that toggles nautical charts, AIS traffic, and marine weather on/off. App works fine with all layers disabled.

#### Data Sources

| Source | Integration | Toggle | Swappable |
|--------|-------------|--------|-----------|
| **Nautical Charts** — OpenSeaMap seamark overlay (buoys, lights, channels) | Leaflet tile layer overlay on map | ✅ | Replace `OPENSEAMAP_TILE_URL` for alt provider |
| **AIS Traffic** — Nearby vessel traffic | Mock 8 vessels near Virginia Capes; renders as blue arrow markers | ✅ | Replace `fetchAISContacts()` body for real API (MarineTraffic, AISHub, Spire) |
| **Marine Weather** — Waves, wind, sea state | Open-Meteo Marine + Weather API (free, no key); mock fallback | ✅ | Already tries real API first, falls back to mock |

#### Sub-steps

- [x] **Added `MarineWeatherData` type to `types/canonical.tsx`** — Wave height, direction, period, wind speed/direction, sea state label, source indicator.
- [x] **Created `src/services/maritimeLayers.ts`** — `MaritimeLayerState` type, `DEFAULT_MARITIME_LAYERS` (all off), `LAYER_META` descriptions, `OPENSEAMAP_TILE_URL`.
- [x] **Created `src/services/aisService.ts`** — `fetchAISContacts(lat, lon, radiusNm)` returns `Contact[]` with `source: "ais"`. Mock data: 8 realistic vessels (container ship, tanker, fishing, tug, pilot, bulk carrier, sailing, fishing). Comments show where to plug in a real API.
- [x] **Created `src/services/weatherService.ts`** — `fetchMarineWeather(lat, lon)` tries Open-Meteo Marine + Weather APIs, falls back to mock. Returns `MarineWeatherData`. Includes `degreesToCardinal()` helper.
- [x] **Created `src/components/MapLayerControls.tsx`** — Collapsible "LAYERS" button on map (top-right). Three checkboxes with icons/labels. Shows AIS count when active. Shows inline weather summary (waves, wind, period, sea state) when weather layer is active.
- [x] **Updated `MissionMap.tsx`** — Accepts `maritimeLayers`, `aisContacts`, `weatherData`, `weatherLoading` props. Toggles OpenSeaMap tile layer via useEffect. Renders AIS contacts as smaller blue arrow markers (distinct from mission contacts). Legend updates dynamically.
- [x] **Updated `App.tsx`** — Manages `maritimeLayers` state + toggle handler. Fetches AIS contacts and marine weather on-demand when layers are toggled on. Clears data when toggled off. Passes everything to MissionMap.
- [x] **Updated docs** — `project_structure.md` and `Implementation.md` reflect new files and architecture.

#### Logging

| Prefix | Covers |
|--------|--------|
| `[FleetCommand:AIS]` | AIS contact generation / fetch |
| `[FleetCommand:Weather]` | Weather API calls, fallback |
| `[FleetCommand:MaritimeLayers]` | Layer config module load |
| `[FleetCommand:MapLayerControls]` | Layer toggle UI interactions |
| `[FleetCommand:Map]` | Tile layer add/remove, AIS rendering |
| `[FleetCommand:App]` | Layer toggle, AIS/weather fetch triggers |

---

## Key Data Flow (Reference)

```
data/mockMissionState.ts  →  mockRawFeed (unknown)
        ↓
normalizeRawFeed(mockRawFeed)
        ↓
NormalizedMissionState
        ↓
App.tsx (holds state, passes to panels)
   ├── MissionMap.tsx        ← ownship, contacts, waypoints, hazards
   │     └── MapLayerControls.tsx  ← toggle UI for maritime layers
   ├── EventTimeline.tsx     ← alerts[]
   └── FleetCommander.tsx    ← decisionEpisodesByEvent[selectedEventId]

Public Maritime Data (toggleable, independent of core mission data):
   services/aisService.ts      → Contact[] (source: "ais")    → MissionMap
   services/weatherService.ts  → MarineWeatherData             → MapLayerControls
   services/maritimeLayers.ts  → OPENSEAMAP_TILE_URL           → MissionMap (tile layer)
```

All updates flow down via props. `selectedEventId` and `selectedContactId` flow up via callbacks.
Maritime layer toggles flow up via `onToggleLayer` callback. Data fetches are triggered by `App.tsx` useEffect hooks.

---

## Definition of Done

A stage is complete when:
- All checkboxes in the stage are ticked.
- The app runs without console errors in the browser.
- The demo scenario (TGT-01 collision risk → event click → Fleet Commander explanation) works end to end.
- All key functions have structured `console.log` entry/exit logs.
- No raw schema types are referenced in any UI component.
