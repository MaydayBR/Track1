# Project Structure — FleetCommand

Reflects the current layout and the planned additions for the 1-day hackathon build.  
Do not invent new packages or folder hierarchies not listed here.

---

## Root Layout

```
Saronic Hackathon/
│
├── data/                          # Mock data (raw feed, pre-normalization)
│   └── mockMissionState.ts        # ✅ Done — exports mockRawFeed
│
├── types/                         # Canonical type library + normalizeRawFeed
│   ├── canonical.tsx              # ✅ Done — all canonical interfaces
│   ├── normalize.tsx              # ✅ Done — normalizeRawFeed implementation
│   └── index.tsx                  # ✅ Done — re-exports everything
│
├── src/                           # 🔧 To build — Vite + React app
│   ├── main.tsx                   # React entry point; mounts <App />
│   ├── App.tsx                    # Root component; holds shared state
│   ├── index.css                  # Tailwind base directives
│   ├── components/
│   │   ├── MissionMap.tsx         # Mission map panel (ownship, route, contacts, hazards, maritime layers)
│   │   ├── EventTimeline.tsx      # Alert/event timeline panel
│   │   ├── FleetCommander.tsx     # Explanation panel (Fleet Commander / captain avatar)
│   │   ├── TelemetryBar.tsx       # Ownship telemetry strip (speed, heading, fuel, health)
│   │   ├── CommsBanner.tsx        # Comms status degraded/ok banner
│   │   ├── MapLayerControls.tsx   # Maritime data layer toggle controls (on map)
│   │   └── ErrorBoundary.tsx      # React error boundary wrapping each panel
│   │
│   └── services/
│       ├── maritimeLayers.ts      # Layer config types, defaults, OpenSeaMap tile URL
│       ├── aisService.ts          # AIS traffic mock (swappable for real API)
│       └── weatherService.ts      # Open-Meteo marine weather + mock fallback
│
├── Docs/                          # Project documentation
│   ├── Implementation.md          # ← This implementation plan
│   ├── project_structure.md       # ← This file
│   ├── UI_UX_doc.md               # UI/UX design specs
│   ├── tech_stack.md              # Tech stack rationale and quick reference
│   ├── arch.md                    # Four-layer architecture reference
│   └── Potential_info.md          # Potential real data sources
│
├── public/                        # Static assets (favicon, avatar image if used)
│   └── captain-avatar.png         # Captain avatar for Fleet Commander panel (optional)
│
├── index.html                     # Vite HTML entry
├── vite.config.ts                 # Vite config
├── tsconfig.json                  # TypeScript config
├── tailwind.config.js             # Tailwind config
├── postcss.config.js              # PostCSS (required by Tailwind)
└── package.json                   # Dependencies + scripts
```

---

## What Already Exists

| Path | Status | Notes |
|------|--------|-------|
| `data/mockMissionState.ts` | ✅ Done | Do not modify unless adding mock events |
| `types/canonical.tsx` | ✅ Done | Do not redefine types anywhere else |
| `types/normalize.tsx` | ✅ Done | Only touch to fix normalization bugs |
| `types/index.tsx` | ✅ Done | Import from `../types` in `src/` components |
| `Docs/` | Partial | `arch.md`, `Potential_info.md`, `tech_stack.md` exist |

---

## What To Build

| Path | Stage | Purpose |
|------|-------|---------|
| `package.json` | Stage 2 | Dependencies + `dev` script |
| `vite.config.ts` | Stage 2 | Path aliases (`@/` → `src/`, `@types/` → `types/`) |
| `tsconfig.json` | Stage 2 | Strict mode, path aliases to match Vite |
| `index.html` | Stage 2 | Vite HTML shell |
| `src/main.tsx` | Stage 2 | Mount `<App />` into `#root` |
| `src/App.tsx` | Stage 2 | Normalize mock data, hold `selectedEventId` + `selectedContactId`, render three panels |
| `src/index.css` | Stage 2 | `@tailwind base/components/utilities` |
| `src/components/MissionMap.tsx` | Stage 2 | Map panel |
| `src/components/EventTimeline.tsx` | Stage 2 | Timeline panel |
| `src/components/FleetCommander.tsx` | Stage 2 | Explanation panel |
| `src/components/TelemetryBar.tsx` | Stage 3 | Top bar with ownship stats |
| `src/components/CommsBanner.tsx` | Stage 3 | Comms degraded banner |

---

## Import Conventions

```ts
// Types — import from the types/ folder
import type { NormalizedMissionState, OwnshipState, Contact } from "../types";
import { normalizeRawFeed } from "../types";

// Mock data
import { mockRawFeed } from "../data/mockMissionState";

// App-internal components — use relative paths
import { MissionMap } from "./components/MissionMap";

// Tailwind CSS — applied via className strings, no CSS imports in components
```

> **Rule:** Never import raw types from `types/canonical.tsx` directly in UI components. Always import via the `types/index.tsx` barrel so the path stays stable.

---

## Configuration Files

### `package.json` (key fields)
```json
{
  "name": "fleet-command",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18",
    "react-dom": "^18",
    "leaflet": "^1",
    "lucide-react": "latest"
  },
  "devDependencies": {
    "@types/leaflet": "latest",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "typescript": "^5",
    "vite": "^5",
    "@vitejs/plugin-react": "latest",
    "tailwindcss": "^3",
    "postcss": "latest",
    "autoprefixer": "latest"
  }
}
```

### `vite.config.ts`
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
```

### `tsconfig.json` (key fields)
```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src", "types", "data"]
}
```

---

## Naming Conventions

| Item | Convention | Example |
|------|------------|---------|
| Component files | PascalCase `.tsx` | `MissionMap.tsx` |
| Utility/data files | camelCase `.ts` | `mockMissionState.ts` |
| Types | PascalCase interfaces | `OwnshipState`, `Contact` |
| Logging prefix | `[FleetCommand:<Module>]` | `[FleetCommand:Map]` |
| Tailwind classes | Utility strings inline | `className="bg-gray-900 text-white"` |
| Props interfaces | `<ComponentName>Props` | `MissionMapProps` |

---

## Out of Scope (Do Not Add)

- No backend/Express server unless you add a live explanation API.
- No database or ORM.
- No OpenAPI codegen.
- No test files (manual demo testing is sufficient for 1 day).
- No `/src/pages/` router — this is a single-page app with no routing.
- No additional packages beyond those in `package.json` above without a clear need.
