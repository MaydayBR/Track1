# FleetCommand

A mission-ready interface that makes a single autonomous vessel’s behavior understandable in real time. Built for **Saronic’s Hackathon — Track #1: UI — Visualizing Autonomous Decisions.**

FleetCommand answers five questions for the operator:

1. **What is the vessel doing right now?** → Telemetry bar + Mission Map  
2. **Why is it doing that?** → Fleet Commander (Reason)  
3. **What risk/constraint is driving that behavior?** → Fleet Commander (Situation + Confidence) + Event Timeline  
4. **What will it likely do next?** → Fleet Commander (Recommendation)  
5. **Does the operator need to care yet?** → Alert severity + Recommendation urgency  

---

## Quick Start

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (e.g. `http://localhost:5173`).

**Other scripts:**

- `npm run build` — TypeScript check + production build  
- `npm run preview` — Serve the production build locally  

---

## Tech Stack

| Technology   | Role                    |
|-------------|-------------------------|
| React 18    | UI components + hooks   |
| Vite        | Build + dev server      |
| TypeScript  | Type safety             |
| Tailwind CSS| Styling                 |
| Leaflet     | Interactive map         |
| Lucide React| Icons                   |

---

## Project Structure

```
├── data/
│   └── mockMissionState.ts    # Mock maritime scenario (Op CLEAN SLATE)
├── types/
│   ├── canonical.tsx         # Canonical types (OwnshipState, Contact, AlertEvent, etc.)
│   ├── normalize.tsx         # normalizeRawFeed(raw) → NormalizedMissionState
│   └── index.tsx             # Re-exports
├── src/
│   ├── main.tsx              # Entry point
│   ├── App.tsx               # Root state, layout, telemetry bar, comms banner
│   ├── index.css             # Tailwind + Leaflet overrides
│   └── components/
│       ├── MissionMap.tsx    # Map: ownship, route, track, waypoints, contacts, hazards
│       ├── EventTimeline.tsx # Alert list (newest first), click → Fleet Commander
│       ├── FleetCommander.tsx# Situation / Reason / Evidence / Recommendation
│       └── ErrorBoundary.tsx # Per-panel error boundary
├── Docs/                     # Implementation plan, UI/UX spec, architecture
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
└── package.json
```

Data flow: **mockRawFeed** → **normalizeRawFeed()** → **NormalizedMissionState** → App passes to Mission Map, Event Timeline, and Fleet Commander. Selection state (`selectedEventId`, `selectedContactId`) is lifted to `App.tsx` and drives which explanation is shown.

---

## Demo Flow

1. **Load the app** — Default Fleet Commander episode (TGT-01 collision risk) and comms-degraded banner are shown; map is centered on ownship.  
2. **Click a timeline event** (e.g. “CPA breach — TGT-01 closing fast”) — Fleet Commander switches to that event’s explanation; the map highlights the linked contact and opens its popup.  
3. **Click a contact on the map** — Fleet Commander shows the episode tied to that contact (if any).  
4. **Use “⊙ CENTER”** on the map to recenter on ownship.  

Mock scenario: **UVS-241 SIREN** on Search Leg 3 with three contacts (TGT-01 critical, TGT-02 elevated, TGT-03 nominal), one hazard zone, and degraded RF comms.

---

## Documentation

- **`Docs/Day_of_Hackathon_Checklist.md`** — **Day-of guide:** get the app working with real data (or mock) on hackathon day  
- **`Docs/Implementation.md`** — Implementation stages and task checklist  
- **`Docs/UI_UX_doc.md`** — Layout, colors, panel specs  
- **`Docs/project_structure.md`** — File layout and conventions  
- **`Docs/arch.md`** — Four-layer architecture  
- **`PRD.md`** — Product requirements and feature list  

---

## Logging

All significant actions and state changes are logged to the browser console with a `[FleetCommand:…]` prefix (e.g. `[FleetCommand:Map]`, `[FleetCommand:Timeline]`, `[FleetCommand:Fleet]`). These logs are left in place for hackathon-day debugging — filter by prefix in DevTools to trace user actions and data flow.

---

## License

Hackathon project — see event terms for usage and licensing.
