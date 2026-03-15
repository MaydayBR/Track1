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
      situation:
        "UVS-241 SIREN is executing Search Leg 3 of 7 at 4.2 kts on heading 047°T. A fast-closing surface contact (TGT-01) has triggered a CPA breach alert. RF comms are degraded; acoustic backup is active.",
      reason:
        "Autonomous collision avoidance logic is actively monitoring TGT-01 and has flagged a potential Rule 16 give-way obligation. The vessel is evaluating an early course alteration to starboard to open the CPA margin above the 0.5 nm safety threshold.",
      confidence: 82,
      confidenceLabel: "High",
      recommendation:
        "Monitor TGT-01 behavior over the next 3 minutes. If CPA does not improve, consider issuing a manual course override to 090°T to create additional separation. No immediate intervention required.",
      expectedNextStep:
        "Autonomous starboard correction of ~15° initiated within 60 sec if TGT-01 bearing remains steady.",
      evidence: [
        { label: "TGT-01 CPA", value: "0.18 nm — below 0.5 nm threshold" },
        { label: "Time to CPA", value: "~6 min at current closing rate" },
        { label: "Bearing rate", value: "Steady — collision geometry confirmed" },
        { label: "Comms status", value: "RF degraded — acoustic fallback active" },
      ],
      generatedAt: mins(1),
    },
    {
      id: "de1",
      triggerEventId: "ev1",
      situation:
        "TGT-01 is bearing 047°T relative, closing at a combined closure rate of ~16 kts. CPA is 0.18 nm, crossing approximately 6 minutes from now. Rule 16 of COLREGS may apply — ownship may be the give-way vessel.",
      reason:
        "The contact's speed and heading create a classic crossing situation where ownship has the obligation to take early and substantial action. Autonomous logic assessed this against the mission track and current sea room.",
      confidence: 88,
      confidenceLabel: "High",
      recommendation:
        "Prepare to authorize a manual starboard alteration to 090°T if autonomous correction is not executed in the next 90 seconds. Ensure acoustic link is ready for command relay if RF remains down.",
      expectedNextStep:
        "Course alteration to open CPA above 0.5 nm. System will reassess contact geometry after maneuver settles.",
      evidence: [
        { label: "TGT-01 bearing", value: "Steady at 040°T — collision geometry" },
        { label: "CPA", value: "0.18 nm in ~6 min" },
        { label: "Speed (TGT-01)", value: "12.4 kts, heading 220°T" },
        { label: "Sea room to starboard", value: ">2 nm — maneuver viable" },
      ],
      generatedAt: mins(2),
    },
    {
      id: "de2",
      triggerEventId: "ev2",
      situation:
        "Ownship is tracking approximately 3° left of the planned track on Leg 3. A correction maneuver has been initiated to return to the centerline within 400 m.",
      reason:
        "Wind-driven current from the northeast is imparting a consistent port set of 0.4 kts. The autonomous track-following algorithm applied a preemptive heading correction to compensate.",
      confidence: 94,
      confidenceLabel: "High",
      recommendation:
        "No action required. Track correction is within normal autonomous tolerance. Verify search coverage is not meaningfully impacted on the port side of the search box.",
      expectedNextStep:
        "Return to planned track within 3 minutes. Heading correction of +5° will be removed once back on centerline.",
      evidence: [
        { label: "Cross-track error", value: "310 m — within 400 m tolerance" },
        { label: "Set and drift", value: "0.4 kts northeasterly" },
        { label: "Correction heading", value: "+5° from nominal" },
        { label: "ETA to centerline", value: "~3 min" },
      ],
      generatedAt: mins(5),
    },
    {
      id: "de3",
      triggerEventId: "ev3",
      situation:
        "RF primary link has been silent for 9 minutes. Acoustic fallback is operating nominally. No command messages are queued. Vessel is operating autonomously within mission parameters.",
      reason:
        "RF degradation is consistent with known ducting conditions at this range and sea state. Acoustic link provides 1,200-baud command capability, which is sufficient for emergency override.",
      confidence: 71,
      confidenceLabel: "Moderate",
      recommendation:
        "If RF is not restored within 15 minutes, consider transmitting a contingency hold command over acoustic to freeze the vessel at the next waypoint. Current mission progress is unaffected.",
      expectedNextStep:
        "Acoustic keepalive pings every 120 seconds. RF auto-retry in progress — link expected to recover at WP-3 approach due to geometry change.",
      evidence: [
        { label: "RF last contact", value: "14:47Z (9 min ago)" },
        { label: "Acoustic link", value: "Active — 1,200 baud" },
        { label: "Queued commands", value: "None" },
        { label: "RF retry", value: "Auto — every 60 sec" },
      ],
      generatedAt: mins(9),
    },
  ],

  // Keyed map for fast UI lookup — mirrors decisionEpisodes by triggerEventId + "default"
  decisionEpisodesByEvent: {
    default: {
      id: "de0",
      triggerEventId: null,
      situation:
        "UVS-241 SIREN is executing Search Leg 3 of 7 at 4.2 kts on heading 047°T. A fast-closing surface contact (TGT-01) has triggered a CPA breach alert. RF comms are degraded; acoustic backup is active.",
      reason:
        "Autonomous collision avoidance logic is actively monitoring TGT-01 and has flagged a potential Rule 16 give-way obligation. The vessel is evaluating an early course alteration to starboard to open the CPA margin above the 0.5 nm safety threshold.",
      confidence: 82,
      confidenceLabel: "High",
      recommendation:
        "Monitor TGT-01 behavior over the next 3 minutes. If CPA does not improve, consider issuing a manual course override to 090°T to create additional separation. No immediate intervention required.",
      expectedNextStep:
        "Autonomous starboard correction of ~15° initiated within 60 sec if TGT-01 bearing remains steady.",
      evidence: [
        { label: "TGT-01 CPA", value: "0.18 nm — below 0.5 nm threshold" },
        { label: "Time to CPA", value: "~6 min at current closing rate" },
        { label: "Bearing rate", value: "Steady — collision geometry confirmed" },
        { label: "Comms status", value: "RF degraded — acoustic fallback active" },
      ],
      generatedAt: mins(1),
    },
    ev1: {
      id: "de1",
      triggerEventId: "ev1",
      situation:
        "TGT-01 is bearing 047°T relative, closing at a combined closure rate of ~16 kts. CPA is 0.18 nm, crossing approximately 6 minutes from now. Rule 16 of COLREGS may apply — ownship may be the give-way vessel.",
      reason:
        "The contact's speed and heading create a classic crossing situation where ownship has the obligation to take early and substantial action. Autonomous logic assessed this against the mission track and current sea room.",
      confidence: 88,
      confidenceLabel: "High",
      recommendation:
        "Prepare to authorize a manual starboard alteration to 090°T if autonomous correction is not executed in the next 90 seconds. Ensure acoustic link is ready for command relay if RF remains down.",
      expectedNextStep:
        "Course alteration to open CPA above 0.5 nm. System will reassess contact geometry after maneuver settles.",
      evidence: [
        { label: "TGT-01 bearing", value: "Steady at 040°T — collision geometry" },
        { label: "CPA", value: "0.18 nm in ~6 min" },
        { label: "Speed (TGT-01)", value: "12.4 kts, heading 220°T" },
        { label: "Sea room to starboard", value: ">2 nm — maneuver viable" },
      ],
      generatedAt: mins(2),
    },
    ev2: {
      id: "de2",
      triggerEventId: "ev2",
      situation:
        "Ownship is tracking approximately 3° left of the planned track on Leg 3. A correction maneuver has been initiated to return to the centerline within 400 m.",
      reason:
        "Wind-driven current from the northeast is imparting a consistent port set of 0.4 kts. The autonomous track-following algorithm applied a preemptive heading correction to compensate.",
      confidence: 94,
      confidenceLabel: "High",
      recommendation:
        "No action required. Track correction is within normal autonomous tolerance. Verify search coverage is not meaningfully impacted on the port side of the search box.",
      expectedNextStep:
        "Return to planned track within 3 minutes. Heading correction of +5° will be removed once back on centerline.",
      evidence: [
        { label: "Cross-track error", value: "310 m — within 400 m tolerance" },
        { label: "Set and drift", value: "0.4 kts northeasterly" },
        { label: "Correction heading", value: "+5° from nominal" },
        { label: "ETA to centerline", value: "~3 min" },
      ],
      generatedAt: mins(5),
    },
    ev3: {
      id: "de3",
      triggerEventId: "ev3",
      situation:
        "RF primary link has been silent for 9 minutes. Acoustic fallback is operating nominally. No command messages are queued. Vessel is operating autonomously within mission parameters.",
      reason:
        "RF degradation is consistent with known ducting conditions at this range and sea state. Acoustic link provides 1,200-baud command capability, which is sufficient for emergency override.",
      confidence: 71,
      confidenceLabel: "Moderate",
      recommendation:
        "If RF is not restored within 15 minutes, consider transmitting a contingency hold command over acoustic to freeze the vessel at the next waypoint. Current mission progress is unaffected.",
      expectedNextStep:
        "Acoustic keepalive pings every 120 seconds. RF auto-retry in progress — link expected to recover at WP-3 approach due to geometry change.",
      evidence: [
        { label: "RF last contact", value: "14:47Z (9 min ago)" },
        { label: "Acoustic link", value: "Active — 1,200 baud" },
        { label: "Queued commands", value: "None" },
        { label: "RF retry", value: "Auto — every 60 sec" },
      ],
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
