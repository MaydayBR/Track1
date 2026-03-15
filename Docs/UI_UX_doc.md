# UI/UX Specification — FleetCommand
**Simplicity first. 1-day hackathon. Basic, clear, operator-readable.**

This doc defines the visual design and UX behavior for the three primary panels.  
Do not over-engineer. No elaborate animations, no complex interactions, no mobile breakpoints beyond a simple fallback.

---

## Core Principle

The UI answers five questions for the operator:

1. **What is the vessel doing right now?** → Telemetry bar + Mission Map
2. **Why is it doing that?** → Fleet Commander (Reason field)
3. **What risk/constraint is driving that behavior?** → Fleet Commander (Situation + Confidence) + Timeline alerts
4. **What will it likely do next?** → Fleet Commander (Recommendation field)
5. **Does the operator need to care yet?** → Alert severity colors + Recommendation urgency

Every panel exists to answer one or more of these questions. If an element doesn't help answer them, don't add it.

---

## Layout

### Three-panel layout (desktop, 1280px+)

```
┌─────────────────────────────────────────────────────────────────┐
│  TELEMETRY BAR — vessel name · mode · speed · heading · health  │
├─────────────────────────────────────────┬───────────────────────┤
│                                         │  FLEET COMMANDER      │
│                                         │  (explanation panel)  │
│          MISSION MAP                    │                       │
│         (largest panel)                 ├───────────────────────┤
│                                         │  EVENT TIMELINE       │
│                                         │  (alert/event list)   │
└─────────────────────────────────────────┴───────────────────────┘
│  COMMS BANNER (shown only when degraded)                        │
└─────────────────────────────────────────────────────────────────┘
```

**Column split:** Map ~60% width, right column ~40%.  
**Right column:** Fleet Commander top half (~55%), Timeline bottom half (~45%).  
**Tailwind approach:** `flex h-screen`, `w-3/5` / `w-2/5`, inner column is `flex flex-col`.

### Fallback (< 1024px)
Show tabs: **Map | Timeline | Fleet Commander**. Not a priority for the demo.

---

## Design System

### Colors (Tailwind utilities)

| Role | Tailwind class | Use |
|------|---------------|-----|
| App background | `bg-gray-950` | Outermost container |
| Panel background | `bg-gray-900` | Each panel card |
| Panel border | `border border-gray-700` | Panel separators |
| Text primary | `text-gray-100` | Headings, key values |
| Text secondary | `text-gray-400` | Labels, timestamps, captions |
| Alert — critical | `text-red-400` / `bg-red-900/30` | Critical severity |
| Alert — warning | `text-amber-400` / `bg-amber-900/30` | Warning severity |
| Alert — info | `text-blue-400` / `bg-blue-900/20` | Info severity |
| Contact — critical | `text-red-400` | Risk level: critical |
| Contact — elevated | `text-amber-400` | Risk level: elevated |
| Contact — nominal | `text-green-400` | Risk level: nominal |
| Health — ok | `text-cyan-400` | Ownship health ok |
| Health — warning | `text-amber-400` | Ownship health warning |
| Health — critical | `text-red-400` | Ownship health critical |
| Selected/active | `ring-2 ring-cyan-500` | Selected event row, contact |

### Typography
Use system font stack (`font-sans`) or a single clean monospace for telemetry values (`font-mono`). No external font imports needed — Tailwind defaults are fine.

| Element | Class |
|---------|-------|
| Panel heading | `text-sm font-semibold uppercase tracking-wider text-gray-400` |
| Body text | `text-sm text-gray-100` |
| Telemetry value | `font-mono text-sm text-gray-100` |
| Timestamp | `text-xs text-gray-500 font-mono` |
| Alert title | `text-sm font-medium` |

### Spacing
Use Tailwind spacing scale. Panels: `p-3` or `p-4`. Internal gaps: `gap-2` or `gap-3`. Keep it consistent — don't mix different padding scales per component.

---

## Panel Specifications

### 1. Telemetry Bar

**Location:** Full-width strip at the top.  
**Height:** ~40px (`h-10`).  
**Background:** `bg-gray-900 border-b border-gray-700`

**Displayed fields (left → right):**

| Field | Source | Format |
|-------|--------|--------|
| Vessel name | `OwnshipState.name` | e.g. `UVS-241 SIREN` |
| Mode | `OwnshipState.modeLabel` | e.g. `AVOIDANCE` |
| Mission phase | `OwnshipState.missionPhase` | e.g. `Search Leg 3` |
| Speed | `OwnshipState.speedKts` | `12.4 kts` |
| Heading | `OwnshipState.headingDeg` | `043°` |
| Health dot | `OwnshipState.health` | Colored circle (cyan/amber/red) |
| Fuel | `OwnshipState.fuelPct` | `78%` |
| Battery | `OwnshipState.batteryPct` | `65%` or `—` |
| Last update | `OwnshipState.updatedAt` | `12:34:01 UTC` |

Separate fields with a `·` or vertical divider (`|`). Keep it one line.

---

### 2. Mission Map

**Location:** Left panel, full height (below telemetry bar).  
**Library:** Leaflet.js (preferred) or SVG viewport.

#### Map Layers (render order — bottom to top)

1. **Basemap** — OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) or dark tile set (e.g. CartoDB Dark Matter). Keep it readable; don't let the basemap distract from overlays.
2. **Mission polygon** — Thin indigo border, very low opacity fill (`rgba(99,102,241,0.1)`). Represents the search/operation area.
3. **Hazard zones** — Red border, low opacity red fill (`rgba(239,68,68,0.15)`), dashed border style.
4. **Planned route** — Dashed indigo polyline connecting ordered waypoints.
5. **Actual track** — Solid cyan polyline of where the vessel has been.
6. **Waypoints** — Small diamond or circle markers. Active waypoint slightly larger or highlighted.
7. **Contacts** — Triangle or circle markers, colored by `riskLevel` (red/amber/green). Show `label` on hover. On click: set `selectedContactId` + log.
8. **Ownship** — Distinct arrow or vessel icon pointing in `headingDeg`. Color reflects `health` (cyan=ok, amber=warning, red=critical). Always rendered on top.

#### Map Interactions
- Click contact → select it → log + update Fleet Commander
- No other complex interactions needed for MVP

#### Map Controls
- Standard Leaflet zoom buttons
- A "Center on ownship" button (`C` key or button in corner)

---

### 3. Event Timeline

**Location:** Bottom-right, scrollable vertically.  
**Header:** "EVENT TIMELINE" label.

#### Row Format (each alert/event)

```
[severity color bar] [TITLE                    ] [timestamp]
                     [detail snippet...]
```

- Left color bar: 3px wide strip in red/amber/blue depending on severity.
- Title: `AlertEvent.title` — concise operator-readable string.
- Timestamp: `AlertEvent.timestamp` formatted as `HH:MM:SS UTC`.
- Detail snippet: First 80 chars of `AlertEvent.detail` (truncated, expandable on click).
- Sorted: newest first.

#### Selected State
- Selected row: `bg-gray-800 ring-1 ring-cyan-500 ring-inset`
- Clicking a row: sets `selectedEventId`, logs `[FleetCommand:Timeline] event selected: <id>`, triggers Fleet Commander update.

#### Empty State
Show "No events recorded." in `text-gray-500`.

---

### 4. Fleet Commander

**Location:** Top-right, fixed height with internal scroll if needed.  
**Header:** "FLEET COMMANDER" label (small, uppercase).

#### Layout

```
┌─────────────────────────────────────────┐
│  [Avatar]   FLEET COMMANDER             │
│  [Confidence badge]                     │
│─────────────────────────────────────────│
│  SITUATION                              │
│  [whatChanged text]                     │
│                                         │
│  REASON                                 │
│  [why text]                             │
│                                         │
│  EVIDENCE                               │
│  • [fact 1]                             │
│  • [fact 2]                             │
│                                         │
│  RECOMMENDATION                         │
│  [recommendation text]                  │
└─────────────────────────────────────────┘
```

#### Avatar
Simple placeholder: use a ship/anchor SVG icon from Lucide, or a circular image.  
Styled as: `w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center`.  
No elaborate avatar required — a simple icon is fine.

#### Confidence Badge
Three levels:

| Value | Badge style |
|-------|-------------|
| `HIGH` or `>= 0.75` | `bg-green-900 text-green-300` |
| `MEDIUM` or `0.4–0.74` | `bg-amber-900 text-amber-300` |
| `LOW` or `< 0.4` | `bg-red-900 text-red-300` |

#### Content Source
- `DecisionEpisode.action` → **Situation**
- `DecisionEpisode.reason` → **Reason**
- `DecisionEpisode.evidence[]` → **Evidence** (bulleted list)
- `DecisionEpisode.projectedNextStep` → **Recommendation**
- `DecisionEpisode.confidence` → **Confidence badge**

On `selectedEventId` change: find `decisionEpisodesByEvent[selectedEventId]`. Fall back to `decisionEpisodesByEvent["default"]` if no match. Log `[FleetCommand:Fleet] rendering episode <id>, confidence <value>`.

#### Empty State
Show "Select an event or contact to see an explanation." in `text-gray-400`.

---

### 5. Comms Banner

**Location:** Bottom of screen (or below telemetry bar — pick one).  
**Visibility:** Only shown when `commsStatus` has any link NOT in state `"up"`.

```
⚠  COMMS DEGRADED — RF link down · Acoustic backup active · Last heard: 12:34:01 UTC
```

Styling: `bg-amber-900/50 text-amber-300 text-xs px-4 py-1`.  
No comms issues? Hide the banner entirely (`hidden`).

---

## UX Interaction Flow

```
Operator opens app
  └─ All three panels load with mock data
  └─ Map centered on ownship; TGT-01 highlighted red (critical)
  └─ Fleet Commander shows default episode
  └─ Timeline shows most recent critical alert at top

Operator clicks critical alert in timeline
  └─ Row highlights (cyan ring)
  └─ Fleet Commander updates to matching DecisionEpisode
  └─ Map highlights related contact (if linked)
  └─ Logs: [FleetCommand:Timeline] + [FleetCommand:Fleet]

Operator clicks TGT-01 contact on map
  └─ Map marks contact as selected
  └─ Fleet Commander updates to contact-focused episode
  └─ Logs: [FleetCommand:Map] contact selected

Operator reads Fleet Commander
  └─ Situation: vessel altered course
  └─ Reason: crossing traffic CPA 0.18nm
  └─ Evidence: 2–4 bullet points
  └─ Recommendation: Monitor — vessel is handling autonomously
```

---

## What NOT to Build

- No elaborate animations or transitions (CSS fade is fine; no GSAP, spring animations).
- No drag-and-drop, no canvas drawing tools.
- No dark/light mode toggle.
- No real-time WebSocket connection (mock data is enough).
- No mobile layout (single-column) unless specifically requested.
- No export, no save, no user accounts.
- No map layer toggles or overlay controls unless you finish everything else.

---

## Logging in UI

Every significant user action should produce a log:

```ts
// Event selected
console.log("[FleetCommand:Timeline] event selected", { id: eventId, severity });

// Contact selected
console.log("[FleetCommand:Map] contact selected", { id: contactId, riskLevel });

// Fleet Commander rendered
console.log("[FleetCommand:Fleet] rendering episode", { id: episodeId, confidence });

// App initialized
console.log("[FleetCommand:App] initialized", { contactCount, alertCount, episodeKeys });
```

This makes it trivial to trace what the user did and what data was shown, without opening the React tree.
