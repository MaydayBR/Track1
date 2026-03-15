// ============================================================================
// MOCK MARITIME DATA MODULE
// Realistic coastal scenario for Op CLEAN SLATE – Sector 4
//
// SCENARIO:
//   UVS-241 SIREN is conducting a Search and Survey mission off the Virginia
//   coast, executing Search Leg 3 of 7 near a traffic separation scheme.
//   Three AIS contacts present:
//     TGT-01 — critical CPA breach (fast mover on intercept heading)
//     TGT-02 — elevated risk (fishing vessel on converging course)
//     TGT-03 — nominal risk (stationary unknown, well separated)
//   RF comms degraded; acoustic backup active.
//   One hazard zone (underwater cabling restriction) within mission area.
//
// USAGE:
//   import { mockRawFeed } from "@/data/mockMissionState";
//   import { normalizeRawFeed } from "@workspace/types";
//   const missionState = normalizeRawFeed(mockRawFeed);
//
// The raw feed intentionally mirrors what a real upstream source (WebSocket,
// REST endpoint, or replay file) would provide. normalizeRawFeed converts it
// into the fully-typed NormalizedMissionState the UI depends on.
// ============================================================================

console.log("[FleetCommand:MockData] mockMissionState module loaded");

const now = new Date();

/** Helper: Date N minutes in the past */
const mins = (n: number): Date => new Date(now.getTime() - n * 60_000);
/** Helper: Date N hours in the future */
const hoursAhead = (n: number): Date => new Date(now.getTime() + n * 3_600_000);
/** Helper: Date N hours in the past */
const hoursBehind = (n: number): Date => new Date(now.getTime() - n * 3_600_000);

// ─── Raw feed object ─────────────────────────────────────────────────────────
// This is intentionally typed as `unknown` to simulate real upstream data.
// normalizeRawFeed validates and coerces every field.
export const mockRawFeed: unknown = {
  // ── Ownship ────────────────────────────────────────────────────────────────
  ownship: {
    id: "ownship-1",
    name: "UVS-241 SIREN",
    // position encoded as { lat, lon } — normalizeRawFeed handles this via getLatLon
    position: { lat: 36.84, lon: -75.96 }, // Off Virginia coast
    headingDeg: 47,                          // Northeast heading
    speedKts: 4.2,                           // Slow search speed
    depthM: null,                            // Surface vessel
    modeLabel: "AUTONOMOUS – SEARCH PATTERN",
    missionPhase: "Search Leg 3 of 7",
    fuelPct: 61,
    batteryPct: 74,
    health: "ok",
    updatedAt: mins(1),                      // Telemetry 1 min old
  },

  // ── Mission ────────────────────────────────────────────────────────────────
  mission: {
    id: "msn-24",
    missionName: "Op CLEAN SLATE – Sector 4",
    missionType: "Search and Survey",
    plannedRoute: [
      { lat: 36.80, lon: -76.02 }, // WP-1 START (SW corner)
      { lat: 36.84, lon: -75.96 }, // WP-2
      { lat: 36.87, lon: -75.93 }, // WP-3
      { lat: 36.89, lon: -75.88 }, // WP-4 (NE corner)
      { lat: 36.86, lon: -75.83 }, // WP-5
      { lat: 36.82, lon: -75.83 }, // WP-6
      { lat: 36.79, lon: -75.88 }, // WP-7
      { lat: 36.80, lon: -76.02 }, // WP-8 END (back to start)
    ],
    actualTrack: [
      { lat: 36.80, lon: -76.02 }, // Started at WP-1
      { lat: 36.81, lon: -75.99 }, // Tracking NE
      { lat: 36.83, lon: -75.97 }, // Minor drift detected
      { lat: 36.84, lon: -75.96 }, // Current position (near WP-2)
    ],
    waypoints: [
      { id: "wp1", sequence: 1, position: { lat: 36.80, lon: -76.02 }, label: "WP-1 START", status: "completed" },
      { id: "wp2", sequence: 2, position: { lat: 36.84, lon: -75.96 }, label: "WP-2", status: "active" },
      { id: "wp3", sequence: 3, position: { lat: 36.87, lon: -75.93 }, label: "WP-3", status: "upcoming" },
      { id: "wp4", sequence: 4, position: { lat: 36.89, lon: -75.88 }, label: "WP-4", status: "upcoming" },
      { id: "wp5", sequence: 5, position: { lat: 36.86, lon: -75.83 }, label: "WP-5", status: "upcoming" },
      { id: "wp6", sequence: 6, position: { lat: 36.82, lon: -75.83 }, label: "WP-6", status: "upcoming" },
      { id: "wp7", sequence: 7, position: { lat: 36.79, lon: -75.88 }, label: "WP-7", status: "upcoming" },
      { id: "wp8", sequence: 8, position: { lat: 36.80, lon: -76.02 }, label: "WP-8 END", status: "upcoming" },
    ],
    searchPolygon: [
      { lat: 36.79, lon: -76.04 }, // SW corner
      { lat: 36.90, lon: -76.04 }, // NW corner
      { lat: 36.90, lon: -75.81 }, // NE corner
      { lat: 36.79, lon: -75.81 }, // SE corner
    ],
    hazardZones: [
      {
        id: "hz1",
        label: "Restricted — Cabling",
        severity: "warning",
        polygon: [
          { lat: 36.85, lon: -75.99 },
          { lat: 36.86, lon: -75.96 },
          { lat: 36.84, lon: -75.95 },
          { lat: 36.83, lon: -75.98 },
        ],
      },
    ],
    startedAt: hoursBehind(3),
    estimatedEndAt: hoursAhead(5),
  },

  // ── Contacts ───────────────────────────────────────────────────────────────
  contacts: [
    {
      id: "c1",
      label: "TGT-01",
      type: "surface",
      position: { lat: 36.87, lon: -75.91 }, // NE of ownship
      headingDeg: 220,                          // SW heading (toward ownship)
      speedKts: 12.4,
      riskLevel: "critical",
      closestPointOfApproachNm: 0.18,
      timeToClosestApproachMin: 6,
      classification: "Fast Mover – Possible Intercept",
      source: "ais",
      updatedAt: mins(2),
    },
    {
      id: "c2",
      label: "TGT-02",
      type: "surface",
      position: { lat: 36.80, lon: -75.89 }, // SE of ownship
      headingDeg: 10,
      speedKts: 5.1,
      riskLevel: "elevated",
      closestPointOfApproachNm: 0.65,
      timeToClosestApproachMin: 22,
      classification: "Fishing Vessel",
      source: "ais",
      updatedAt: mins(4),
    },
    {
      id: "c3",
      label: "TGT-03",
      type: "unknown",
      position: { lat: 36.82, lon: -76.01 }, // W of ownship
      headingDeg: 90,
      speedKts: 0.3,
      riskLevel: "nominal",
      closestPointOfApproachNm: 1.8,
      timeToClosestApproachMin: 85,
      classification: "Stationary / Unknown",
      source: "radar",
      updatedAt: mins(9),
    },
  ],

  // ── Alert Events ───────────────────────────────────────────────────────────
  alerts: [
    {
      id: "ev1",
      timestamp: mins(2),
      severity: "critical",
      category: "Contact Risk",
      title: "CPA breach — TGT-01 closing fast",
      detail: "TGT-01 on intercept bearing 220°T, CPA 0.18 nm in ~6 min. Rule-of-road precedence unclear.",
      relatedContactId: "c1",
      isAcknowledged: false,
    },
    {
      id: "ev2",
      timestamp: mins(5),
      severity: "warning",
      category: "Route",
      title: "Minor deviation — currents pushing port",
      detail: "Ownship tracking 3° left of planned track. Correction maneuver initiated.",
      isAcknowledged: false,
    },
    {
      id: "ev3",
      timestamp: mins(9),
      severity: "warning",
      category: "Comms",
      title: "RF link degraded — 9 min since last ping",
      detail: "Last RF contact at 14:47Z. Acoustic backup active. No data loss yet.",
      isAcknowledged: true,
    },
    {
      id: "ev4",
      timestamp: mins(14),
      severity: "info",
      category: "Mission",
      title: "WP-2 approach — entering leg 3",
      detail: "Ownship within 0.3 nm of WP-2. Transitioning to Search Leg 3.",
      relatedWaypointId: "wp2",
      isAcknowledged: true,
    },
    {
      id: "ev5",
      timestamp: mins(21),
      severity: "info",
      category: "Contact",
      title: "New contact — TGT-03 detected",
      detail: "Stationary surface contact bearing 265°T at 1.8 nm. Classification: Unknown.",
      relatedContactId: "c3",
      isAcknowledged: true,
    },
    {
      id: "ev6",
      timestamp: mins(38),
      severity: "info",
      category: "Mission",
      title: "Hazard zone proximity — restricted cabling area",
      detail: "Ownship within 0.5 nm of cabling restriction zone. Auto-deconfliction active.",
      isAcknowledged: true,
    },
    {
      id: "ev7",
      timestamp: mins(47),
      severity: "nominal",
      category: "System",
      title: "Telemetry nominal — all sensors green",
      detail: "Sonar, INS, and GPS within spec. System health 98%.",
      isAcknowledged: true,
    },
  ],

  // ── Decision Episodes (hardcoded for Stage 1; synthesised in Stage 3) ──────
  decisionEpisodes: [
    {
      id: "de0",
      triggerEventId: null,
      situation: "Fast mover approaching — CPA breach alert active",
      action: "SIREN initiated starboard turn to increase separation from TGT-01.",
      confidence: 82,
      confidenceLabel: "High",
      generatedAt: mins(1),
    },
    {
      id: "de1",
      triggerEventId: "ev1",
      situation: "Fast mover encountered — collision risk",
      action: "SIREN turned starboard to open CPA above safety threshold.",
      confidence: 88,
      confidenceLabel: "High",
      generatedAt: mins(2),
    },
    {
      id: "de2",
      triggerEventId: "ev2",
      situation: "Current pushing vessel off track",
      action: "SIREN adjusted heading 5° starboard to return to planned route.",
      confidence: 94,
      confidenceLabel: "High",
      generatedAt: mins(5),
    },
    {
      id: "de3",
      triggerEventId: "ev3",
      situation: "RF communications lost",
      action: "SIREN switched to acoustic backup and continued mission autonomously.",
      confidence: 71,
      confidenceLabel: "Moderate",
      generatedAt: mins(9),
    },
  ],

  decisionEpisodesByEvent: {
    default: {
      id: "de0",
      triggerEventId: null,
      situation: "Fast mover approaching — CPA breach alert active",
      action: "SIREN initiated starboard turn to increase separation from TGT-01.",
      confidence: 82,
      confidenceLabel: "High",
      generatedAt: mins(1),
    },
    ev1: {
      id: "de1",
      triggerEventId: "ev1",
      situation: "Fast mover encountered — collision risk",
      action: "SIREN turned starboard to open CPA above safety threshold.",
      confidence: 88,
      confidenceLabel: "High",
      generatedAt: mins(2),
    },
    ev2: {
      id: "de2",
      triggerEventId: "ev2",
      situation: "Current pushing vessel off track",
      action: "SIREN adjusted heading 5° starboard to return to planned route.",
      confidence: 94,
      confidenceLabel: "High",
      generatedAt: mins(5),
    },
    ev3: {
      id: "de3",
      triggerEventId: "ev3",
      situation: "RF communications lost",
      action: "SIREN switched to acoustic backup and continued mission autonomously.",
      confidence: 71,
      confidenceLabel: "Moderate",
      generatedAt: mins(9),
    },
  },

  // ── Comms ──────────────────────────────────────────────────────────────────
  commsStatus: {
    linkLabel: "RF Primary",
    isStale: true,
    lastContactAt: mins(9),
    staleSec: 9 * 60,
    degraded: true,
  },

  // ── Telemetry ──────────────────────────────────────────────────────────────
  telemetry: {
    vehicleId: "ownship-1",
    ts: now.toISOString(),
    batteryPct: 74,
    propulsionState: "nominal",
    powerDrawKw: 2.3,
    cpuLoadPct: 18,
    sensorHealth: {
      gps: "ok",
      ins: "ok",
      sonar: "ok",
      radar: "ok",
      ais: "ok",
    },
    subsystemHealth: {
      navigation: "ok",
      propulsion: "ok",
      communications: "warning",
      payload: "ok",
    },
  },
};

console.log("[FleetCommand:MockData] mockRawFeed created:", {
  hasOwnship: true,
  hasMission: true,
  contactCount: 3,
  alertCount: 7,
  episodeCount: 4,
  hasComms: true,
  hasTelemetry: true,
});

// ─── ASV-2: UVS-118 TRITON — ISR patrol, Virginia coast NE sector ─────────────
export const mockRawFeed2: unknown = {
  ownship: {
    id: "ownship-2",
    name: "UVS-118 TRITON",
    position: { lat: 37.02, lon: -75.72 },
    headingDeg: 135,
    speedKts: 6.1,
    depthM: null,
    modeLabel: "AUTONOMOUS – PATROL ROUTE",
    missionPhase: "Patrol Leg 2 of 4",
    fuelPct: 78,
    batteryPct: 82,
    health: "ok",
    updatedAt: mins(2),
  },

  mission: {
    id: "msn-31",
    missionName: "Op WATCHDOG – Sector 2",
    missionType: "ISR Patrol",
    plannedRoute: [
      { lat: 36.98, lon: -75.78 },
      { lat: 37.02, lon: -75.72 },
      { lat: 37.06, lon: -75.65 },
      { lat: 37.04, lon: -75.60 },
      { lat: 36.99, lon: -75.63 },
      { lat: 36.98, lon: -75.78 },
    ],
    actualTrack: [
      { lat: 36.98, lon: -75.78 },
      { lat: 37.00, lon: -75.75 },
      { lat: 37.02, lon: -75.72 },
    ],
    waypoints: [
      { id: "tw1", sequence: 1, position: { lat: 36.98, lon: -75.78 }, label: "WP-1 START", status: "completed" },
      { id: "tw2", sequence: 2, position: { lat: 37.02, lon: -75.72 }, label: "WP-2", status: "active" },
      { id: "tw3", sequence: 3, position: { lat: 37.06, lon: -75.65 }, label: "WP-3", status: "upcoming" },
      { id: "tw4", sequence: 4, position: { lat: 37.04, lon: -75.60 }, label: "WP-4", status: "upcoming" },
      { id: "tw5", sequence: 5, position: { lat: 36.99, lon: -75.63 }, label: "WP-5", status: "upcoming" },
      { id: "tw6", sequence: 6, position: { lat: 36.98, lon: -75.78 }, label: "WP-6 END", status: "upcoming" },
    ],
    searchPolygon: [
      { lat: 36.96, lon: -75.80 },
      { lat: 37.08, lon: -75.80 },
      { lat: 37.08, lon: -75.58 },
      { lat: 36.96, lon: -75.58 },
    ],
    hazardZones: [
      {
        id: "thz1",
        label: "Shipping Lane — Exclusion",
        severity: "warning",
        polygon: [
          { lat: 37.03, lon: -75.69 },
          { lat: 37.05, lon: -75.66 },
          { lat: 37.04, lon: -75.64 },
          { lat: 37.02, lon: -75.67 },
        ],
      },
    ],
    startedAt: hoursBehind(2),
    estimatedEndAt: hoursAhead(6),
  },

  contacts: [
    {
      id: "tc1",
      label: "CON-A",
      type: "surface",
      position: { lat: 37.04, lon: -75.68 },
      headingDeg: 185,
      speedKts: 8.7,
      riskLevel: "elevated",
      closestPointOfApproachNm: 0.52,
      timeToClosestApproachMin: 18,
      classification: "Container Ship",
      source: "ais",
      updatedAt: mins(3),
    },
    {
      id: "tc2",
      label: "CON-B",
      type: "surface",
      position: { lat: 36.99, lon: -75.66 },
      headingDeg: 60,
      speedKts: 2.1,
      riskLevel: "nominal",
      closestPointOfApproachNm: 2.1,
      timeToClosestApproachMin: 45,
      classification: "Sailing Vessel",
      source: "radar",
      updatedAt: mins(7),
    },
  ],

  alerts: [
    {
      id: "tev1",
      timestamp: mins(3),
      severity: "warning",
      category: "Contact Risk",
      title: "Shipping lane conflict — CON-A approaching",
      detail: "CON-A bearing 320°T at 0.52 nm CPA. Vessel entering exclusion zone margin.",
      relatedContactId: "tc1",
      isAcknowledged: false,
    },
    {
      id: "tev2",
      timestamp: mins(11),
      severity: "info",
      category: "Mission",
      title: "WP-2 approach — transitioning leg 2",
      detail: "TRITON within 0.4 nm of WP-2. Patrol leg 2 underway on schedule.",
      relatedWaypointId: "tw2",
      isAcknowledged: true,
    },
    {
      id: "tev3",
      timestamp: mins(22),
      severity: "info",
      category: "Contact",
      title: "New contact — CON-B detected",
      detail: "Slow-moving sailing vessel bearing 200°T at 2.1 nm. Nominal risk.",
      relatedContactId: "tc2",
      isAcknowledged: true,
    },
    {
      id: "tev4",
      timestamp: mins(40),
      severity: "nominal",
      category: "System",
      title: "All sensors nominal — ISR payload active",
      detail: "EO/IR camera and AIS receiver operating within spec. Data link healthy.",
      isAcknowledged: true,
    },
  ],

  decisionEpisodes: [
    {
      id: "tde0",
      triggerEventId: null,
      situation: "Container ship approaching patrol route",
      action: "TRITON shifted patrol track 500m to port to avoid shipping lane conflict.",
      confidence: 79,
      confidenceLabel: "High",
      generatedAt: mins(3),
    },
    {
      id: "tde1",
      triggerEventId: "tev1",
      situation: "Container ship encountered — exclusion zone conflict",
      action: "TRITON offset 500m to port to maintain safe standoff from CON-A.",
      confidence: 83,
      confidenceLabel: "High",
      generatedAt: mins(3),
    },
  ],

  decisionEpisodesByEvent: {
    default: {
      id: "tde0",
      triggerEventId: null,
      situation: "Container ship approaching patrol route",
      action: "TRITON shifted patrol track 500m to port to avoid shipping lane conflict.",
      confidence: 79,
      confidenceLabel: "High",
      generatedAt: mins(3),
    },
    tev1: {
      id: "tde1",
      triggerEventId: "tev1",
      situation: "Container ship encountered — exclusion zone conflict",
      action: "TRITON offset 500m to port to maintain safe standoff from CON-A.",
      confidence: 83,
      confidenceLabel: "High",
      generatedAt: mins(3),
    },
  },

  commsStatus: {
    linkLabel: "RF Primary",
    isStale: false,
    lastContactAt: mins(1),
    staleSec: 60,
    degraded: false,
  },

  telemetry: {
    vehicleId: "ownship-2",
    ts: now.toISOString(),
    batteryPct: 82,
    propulsionState: "nominal",
    powerDrawKw: 3.1,
    cpuLoadPct: 22,
    sensorHealth: {
      gps: "ok",
      ins: "ok",
      sonar: "ok",
      radar: "ok",
      ais: "ok",
    },
    subsystemHealth: {
      navigation: "ok",
      propulsion: "ok",
      communications: "ok",
      payload: "ok",
    },
  },
};

// ─── ASV-3: UVS-305 AEGIS — Mine countermeasures, Virginia coast south ────────
export const mockRawFeed3: unknown = {
  ownship: {
    id: "ownship-3",
    name: "UVS-305 AEGIS",
    position: { lat: 36.66, lon: -75.88 },
    headingDeg: 22,
    speedKts: 3.2,
    depthM: null,
    modeLabel: "AUTONOMOUS – MCM SURVEY",
    missionPhase: "Survey Lane 5 of 12",
    fuelPct: 45,
    batteryPct: 61,
    health: "warning",
    updatedAt: mins(3),
  },

  mission: {
    id: "msn-47",
    missionName: "Op SWEEP – Sector 7",
    missionType: "Mine Countermeasures",
    plannedRoute: [
      { lat: 36.62, lon: -75.90 },
      { lat: 36.66, lon: -75.88 },
      { lat: 36.70, lon: -75.86 },
      { lat: 36.73, lon: -75.83 },
      { lat: 36.71, lon: -75.79 },
      { lat: 36.67, lon: -75.80 },
      { lat: 36.62, lon: -75.90 },
    ],
    actualTrack: [
      { lat: 36.62, lon: -75.90 },
      { lat: 36.64, lon: -75.89 },
      { lat: 36.66, lon: -75.88 },
    ],
    waypoints: [
      { id: "aw1", sequence: 1, position: { lat: 36.62, lon: -75.90 }, label: "WP-1 START", status: "completed" },
      { id: "aw2", sequence: 2, position: { lat: 36.66, lon: -75.88 }, label: "WP-2", status: "active" },
      { id: "aw3", sequence: 3, position: { lat: 36.70, lon: -75.86 }, label: "WP-3", status: "upcoming" },
      { id: "aw4", sequence: 4, position: { lat: 36.73, lon: -75.83 }, label: "WP-4", status: "upcoming" },
      { id: "aw5", sequence: 5, position: { lat: 36.71, lon: -75.79 }, label: "WP-5", status: "upcoming" },
      { id: "aw6", sequence: 6, position: { lat: 36.67, lon: -75.80 }, label: "WP-6", status: "upcoming" },
      { id: "aw7", sequence: 7, position: { lat: 36.62, lon: -75.90 }, label: "WP-7 END", status: "upcoming" },
    ],
    searchPolygon: [
      { lat: 36.60, lon: -75.93 },
      { lat: 36.75, lon: -75.93 },
      { lat: 36.75, lon: -75.77 },
      { lat: 36.60, lon: -75.77 },
    ],
    hazardZones: [
      {
        id: "ahz1",
        label: "Suspected Minefield — RESTRICTED",
        severity: "critical",
        polygon: [
          { lat: 36.68, lon: -75.87 },
          { lat: 36.70, lon: -75.84 },
          { lat: 36.69, lon: -75.82 },
          { lat: 36.67, lon: -75.85 },
        ],
      },
    ],
    startedAt: hoursBehind(4),
    estimatedEndAt: hoursAhead(4),
  },

  contacts: [
    {
      id: "ac1",
      label: "OBJ-01",
      type: "unknown",
      position: { lat: 36.68, lon: -75.85 },
      headingDeg: 0,
      speedKts: 0.0,
      riskLevel: "elevated",
      closestPointOfApproachNm: 0.3,
      timeToClosestApproachMin: 14,
      classification: "Bottom Anomaly – Possible Ordnance",
      source: "sonar",
      updatedAt: mins(6),
    },
  ],

  alerts: [
    {
      id: "aev1",
      timestamp: mins(6),
      severity: "warning",
      category: "Sensor",
      title: "Sonar anomaly — possible bottom object",
      detail: "MCM sonar detected bottom anomaly at 36.68°N 75.85°W. Flagged for re-pass verification.",
      relatedContactId: "ac1",
      isAcknowledged: false,
    },
    {
      id: "aev2",
      timestamp: mins(15),
      severity: "warning",
      category: "System",
      title: "Battery below 65% — endurance caution",
      detail: "Current 61% battery at 3.2 kts gives ~4.8 hr remaining. Survey completion at risk if power draw increases.",
      isAcknowledged: false,
    },
    {
      id: "aev3",
      timestamp: mins(28),
      severity: "info",
      category: "Mission",
      title: "Survey lane 5 started",
      detail: "AEGIS transitioned to survey lane 5. MCM sensor active, recording sea floor data.",
      isAcknowledged: true,
    },
    {
      id: "aev4",
      timestamp: mins(55),
      severity: "info",
      category: "Mission",
      title: "Survey lanes 1–4 complete — coverage 33%",
      detail: "Four of twelve survey lanes completed. No confirmed contacts in cleared sectors.",
      isAcknowledged: true,
    },
  ],

  decisionEpisodes: [
    {
      id: "ade0",
      triggerEventId: null,
      situation: "Sonar anomaly detected — possible bottom object",
      action: "AEGIS queued re-pass maneuver on OBJ-01 for verification.",
      confidence: 67,
      confidenceLabel: "Moderate",
      generatedAt: mins(6),
    },
    {
      id: "ade1",
      triggerEventId: "aev1",
      situation: "Possible mine detected on sonar",
      action: "AEGIS maintained 50m standoff and began re-pass verification sweep.",
      confidence: 67,
      confidenceLabel: "Moderate",
      generatedAt: mins(6),
    },
    {
      id: "ade2",
      triggerEventId: "aev2",
      situation: "Battery below endurance threshold",
      action: "AEGIS reduced sensor duty cycle to extend mission range.",
      confidence: 91,
      confidenceLabel: "High",
      generatedAt: mins(15),
    },
  ],

  decisionEpisodesByEvent: {
    default: {
      id: "ade0",
      triggerEventId: null,
      situation: "Sonar anomaly detected — possible bottom object",
      action: "AEGIS queued re-pass maneuver on OBJ-01 for verification.",
      confidence: 67,
      confidenceLabel: "Moderate",
      generatedAt: mins(6),
    },
    aev1: {
      id: "ade1",
      triggerEventId: "aev1",
      situation: "Possible mine detected on sonar",
      action: "AEGIS maintained 50m standoff and began re-pass verification sweep.",
      confidence: 67,
      confidenceLabel: "Moderate",
      generatedAt: mins(6),
    },
    aev2: {
      id: "ade2",
      triggerEventId: "aev2",
      situation: "Battery below endurance threshold",
      action: "AEGIS reduced sensor duty cycle to extend mission range.",
      confidence: 91,
      confidenceLabel: "High",
      generatedAt: mins(15),
    },
  },

  commsStatus: {
    linkLabel: "RF Primary",
    isStale: false,
    lastContactAt: mins(2),
    staleSec: 120,
    degraded: false,
  },

  telemetry: {
    vehicleId: "ownship-3",
    ts: now.toISOString(),
    batteryPct: 61,
    propulsionState: "nominal",
    powerDrawKw: 2.3,
    cpuLoadPct: 31,
    sensorHealth: {
      gps: "ok",
      ins: "ok",
      sonar: "ok",
      radar: "ok",
      ais: "ok",
    },
    subsystemHealth: {
      navigation: "ok",
      propulsion: "ok",
      communications: "ok",
      payload: "warning",
    },
  },
};

/** All three ASV raw feeds — index matches ASV number (0=SIREN, 1=TRITON, 2=AEGIS) */
export const mockRawFeeds: unknown[] = [mockRawFeed, mockRawFeed2, mockRawFeed3];

console.log("[FleetCommand:MockData] mockRawFeeds array created:", {
  asvCount: 3,
  ids: ["ownship-1 SIREN", "ownship-2 TRITON", "ownship-3 AEGIS"],
});
