# Day-of Hackathon Checklist — FleetCommand

**Track #1: UI — Visualizing Autonomous Decisions**  
Use this doc on the day of the hackathon to get your app working as planned—with **real data** (or mock data if real streams aren’t ready yet).

---

## 1. Pre-Flight: Verify Mock Demo Works

Do this first so you have a known-good baseline.

| Step | Action | Expected |
|------|--------|----------|
| 1.1 | `cd` to project root | — |
| 1.2 | `npm install` | No errors |
| 1.3 | `npm run dev` | Dev server starts (e.g. `http://localhost:5173`) |
| 1.4 | Open app in browser | Map, timeline, Fleet Commander load; no console errors |
| 1.5 | Click a timeline event | Fleet Commander updates; map highlights contact |
| 1.6 | Click a contact on the map | Fleet Commander shows contact explanation |
| 1.7 | Filter console by `[FleetCommand:` | Structured logs appear for normalize, map, timeline, fleet |

If anything fails, check `Docs/Bug_tracking.md` and fix before switching to real data.

---

## 2. Your Single Integration Point

The app gets mission state from **one place**:

```
Data source (mock or real)  →  normalizeRawFeed(raw)  →  NormalizedMissionState  →  UI
```

- **Current (mock):** `src/App.tsx` calls `normalizeRawFeed(mockRawFeed)` from `data/mockMissionState.ts`.
- **To use real data:** Replace or augment that call so `normalizeRawFeed` receives the **real** payload (from API, WebSocket, or replay file). The UI does not change—it already consumes `NormalizedMissionState`.

So on the day you only need to:

1. Obtain the real feed (REST, WebSocket, or file).
2. Pass that feed into `normalizeRawFeed()` instead of (or in addition to) `mockRawFeed`.
3. If the real schema differs from the mock, extend `types/normalize.tsx` to map the new fields; do **not** change canonical types or UI components for schema quirks.

---

## 3. Data Source Options (Pick One or Combine)

### Option A: REST API

If Saronic or the event provides a REST endpoint that returns a single mission-state blob:

1. Create a small data module, e.g. `src/data/realFeed.ts` (or `data/realFeed.ts`).
2. Fetch the URL (e.g. from `import.meta.env.VITE_MISSION_API_URL` or a constant).
3. Parse JSON and pass to `normalizeRawFeed(response)`.
4. In `App.tsx`, replace the mock init with:
   - Either call your fetch function and then `normalizeRawFeed(result)` (with loading and error state),
   - Or keep mock as fallback when the API is unavailable.

**Env example:**  
`.env` (and `.env.example` for the team):

```bash
VITE_MISSION_API_URL=https://api.example.com/mission/state
```

Use in code: `const url = import.meta.env.VITE_MISSION_API_URL;`

### Option B: WebSocket

If the feed is a live stream:

1. Open a WebSocket in `App.tsx` (or a small hook like `useMissionFeed(url)`).
2. On each message, parse JSON and run `normalizeRawFeed(payload)`.
3. Store the result in state (e.g. `setMissionState(normalized)`) so the UI re-renders on updates.
4. Handle connect/disconnect and show comms status (you already have `commsStatus` and CommsBanner).

Keep mock as initial state or fallback when the socket is disconnected.

### Option C: Replay / Log File

If you get a replay file (e.g. JSON array or NDJSON of snapshots):

1. Load the file (e.g. `fetch('/replay.json')` from `public/` or a URL).
2. Either use the first frame for a static demo, or step through frames on a timer/button and call `normalizeRawFeed(frame)` for each step.
3. Same integration point: whatever object you pass into `normalizeRawFeed` becomes the single source of truth for the UI.

### Option D: Mock-Only (Real Data Not Ready)

If real data isn’t available on the day:

- Run the app with `mockRawFeed` as you do now. Your demo is already “as planned” with mock data.
- Document in one sentence: “Today we’re on mock data; we’ve built the app so we only need to swap the feed into `normalizeRawFeed()` when the live API/replay is provided.”

---

## 4. What the Real Feed Should Look Like (For the Normalizer)

`normalizeRawFeed(raw: unknown)` expects a **single object** that can contain (all optional from the normalizer’s perspective; missing fields get defaults):

| Section | Purpose | Mock reference |
|---------|---------|-----------------|
| `ownship` | Vessel position, heading, speed, mode, phase, fuel, battery, health, `updatedAt` | `data/mockMissionState.ts` → `ownship` |
| `mission` | `plannedRoute`, `actualTrack`, `waypoints`, `searchPolygon`, `hazardZones` | Same file → `mission` |
| `contacts` | Array of contacts with id, position, heading, speed, riskLevel, cpaNmi, tcpaMin, etc. | Same file → `contacts` |
| `alerts` | Array of events with id, timestamp, severity, title, detail, `relatedContactId` | Same file → `alerts` |
| `decisionEpisodesByEvent` | Map of eventId → { situation, reason, confidence, recommendation } | Same file → `decisionEpisodesByEvent` |
| `commsStatus` | `isStale`, `degraded`, optional message | Same file → `commsStatus` |

Position can be `{ lat, lon }` or top-level `lat`/`lon`. Timestamps can be ISO strings or numbers. The normalizer tolerates missing fields and uses safe defaults.

If the **provided** data uses different keys or structure, add branches in `types/normalize.tsx` to map them into these concepts. Do not change `types/canonical.tsx` or UI components for upstream renames.

---

## 5. Public Maritime Data (Optional)

The track mentions “publicly available maritime data sources.” These are **add-ons**; your app already works with mock (or real) mission data alone.

| Source | Use case | Integration idea |
|--------|----------|-------------------|
| AIS-style traffic | Extra contacts or context | Merge AIS results into a `contacts`-like array before or inside normalization, or add a second layer on the map |
| Nautical charts / ENC | Basemap or obstacles | Use as Leaflet tile layer or GeoJSON overlay; no change to `NormalizedMissionState` |
| Weather / tides | Context for “why” | Optional panel or tooltip; can feed into a richer Fleet Commander explanation if you have an API |

Only add these if you have time; they are not required for “app working as planned with mock data.”

---

## 6. Step-by-Step: “Get App Working as Planned” on the Day

### If you’re staying on mock data

1. Run through **Section 1 (Pre-Flight)** and fix any failures.
2. Demo as-is: same flow (timeline → Fleet Commander, map contacts, telemetry bar, comms banner).
3. Optional: Add a one-line comment in `App.tsx` above the mock import: `// TODO: replace with real feed when API/replay is provided`.

### If you’re switching to real data

1. Run through **Section 1** so mock works.
2. Get the real data spec or sample (REST URL, WebSocket URL, or replay file).
3. Implement the chosen **Option A/B/C** so that:
   - You obtain one `raw` object (per request, message, or frame).
   - You call `normalizeRawFeed(raw)` on it.
   - You pass the result into the same `App` state that currently holds the normalized mock state.
4. If the real payload shape differs from the mock, extend `types/normalize.tsx` (e.g. alternate key names, nested objects). Log with `[FleetCommand:Normalize]` when you hit fallbacks or new branches.
5. Test: load app → see real ownship/contacts/alerts (or first frame of replay); click timeline and map → Fleet Commander updates.
6. If real data is incomplete, rely on normalizer defaults and optional UI (e.g. “No contacts” or “No alerts”) so the app doesn’t crash.

### If real data arrives mid-day

1. Keep mock as default so the app always runs.
2. Add a simple switch: env flag or UI toggle (e.g. “Use live feed”) that chooses between `mockRawFeed` and the real source.
3. When the live feed is on, use the same `normalizeRawFeed` path; no need to change panels or types.

---

## 7. Quick Reference

| I want to… | Do this |
|------------|--------|
| Run the app | `npm install && npm run dev` |
| Keep using mock data | No change; already in `App.tsx` via `mockRawFeed` |
| Use a real API | Fetch in a small module or `App`, then `normalizeRawFeed(response)` and set state |
| Use a WebSocket | Subscribe in `App` (or a hook), on message: `normalizeRawFeed(JSON.parse(msg))` and set state |
| Use a replay file | Load JSON/NDJSON, then for each frame `normalizeRawFeed(frame)` and set state |
| Support a new schema | Edit only `types/normalize.tsx`; add branches and keep returning `NormalizedMissionState` |
| Add AIS/charts/weather | Add as separate map layers or optional panels; no change to core data flow |

---

## 8. What “Working as Planned” Means

- **With mock data:** App loads; map shows ownship, route, track, waypoints, contacts, hazards; timeline shows alerts; clicking an event or contact updates Fleet Commander; telemetry bar and comms banner reflect state; no console errors.
- **With real data:** Same behavior, but ownship, contacts, alerts, and (if provided) decision episodes come from the real feed. If the feed is partial, defaults and optional empty states keep the UI stable.

You’re done when the operator can understand what the autonomous system is doing (telemetry + map), why (Fleet Commander), and what matters (timeline + severity + recommendation)—using either mock or real data through the same pipeline.
