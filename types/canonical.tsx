// ============================================================================
// CANONICAL FLEET COMMAND TYPES
// Single source of truth for all shared types across the FleetCommand system.
//
// These types define the stable UI contract between the Presentation Layer and
// the upstream Adaptive / Explanation layers. No package should redefine these
// locally — always import from "@workspace/types".
//
// NOTE: "any" usage is intentionally confined to normalizeRawFeed (normalize.ts).
// All other files must use these canonical types without casts.
// ============================================================================

// ─── Primitives ──────────────────────────────────────────────────────────────

/** Geographic coordinate in decimal degrees */
export interface LatLon {
    lat: number; // Latitude: -90 to +90
    lon: number; // Longitude: -180 to +180
  }
  
  // ─── Ownship ─────────────────────────────────────────────────────────────────
  
  /** Ownship (the monitored autonomous vessel) current state */
  export interface OwnshipState {
    id: string;
    name: string;
    position: LatLon;
    headingDeg: number;        // True heading, 0–360° (0 = north, 90 = east)
    speedKts: number;          // Speed over ground in knots
    depthM: number | null;     // Depth in metres; null for surface vessels
    modeLabel: string;         // Human-readable autonomy mode label
    missionPhase: string;      // Current mission phase description
    fuelPct: number;           // Fuel remaining, 0–100
    batteryPct: number | null; // Battery remaining, 0–100; null if N/A
    health?: "ok" | "warning" | "critical";
    updatedAt: Date;
  }
  
  // ─── Contacts ────────────────────────────────────────────────────────────────
  
  /** Broad contact classification */
  export type ContactType = "surface" | "subsurface" | "air" | "unknown";
  
  /** Standardised risk / collision-threat level */
  export type RiskLevel = "critical" | "elevated" | "nominal" | "none";
  
  /** Tracked external contact — AIS target, radar return, or sensor detection */
  export interface Contact {
    id: string;
    label: string;                    // Short operator label (e.g. "TGT-01")
    type: ContactType;
    position: LatLon;
    headingDeg: number;               // True heading, 0–360°
    speedKts: number;
    riskLevel: RiskLevel;
    closestPointOfApproachNm: number; // CPA — closest predicted distance (nm)
    timeToClosestApproachMin: number; // TCPA — time to CPA (minutes)
    classification: string;           // Detailed classification string
    source?: string;                  // "ais" | "radar" | "eo"
    updatedAt: Date;
  }
  
  // ─── Mission Geometry ─────────────────────────────────────────────────────────
  
  /** Waypoint progress status */
  export type WaypointStatus = "completed" | "active" | "upcoming";
  
  /** A single point in the planned mission route */
  export interface Waypoint {
    id: string;
    sequence: number;      // Order in route (1, 2, 3 …)
    position: LatLon;
    label: string;         // Operator label (e.g. "WP-2")
    status: WaypointStatus;
  }
  
  /** Severity level for restricted / hazard zones */
  export type HazardSeverity = "critical" | "warning" | "info";
  
  /** Restricted or hazard area with geographic boundary */
  export interface HazardZone {
    id: string;
    label: string;
    polygon: LatLon[];
    severity: HazardSeverity;
  }
  
  /** Complete mission definition: route, track, waypoints, search area, hazards */
  export interface MissionObject {
    id: string;
    missionName: string;
    missionType: string;
    plannedRoute: LatLon[];
    actualTrack: LatLon[];
    waypoints: Waypoint[];
    searchPolygon: LatLon[] | null;
    hazardZones: HazardZone[];
    startedAt: Date;
    estimatedEndAt: Date;
  }
  
  // ─── Alert Events ─────────────────────────────────────────────────────────────
  
  /** Alert severity level */
  export type AlertSeverity = "critical" | "warning" | "info" | "nominal";
  
  /** Timestamped event in the operator timeline */
  export interface AlertEvent {
    id: string;
    timestamp: Date;
    severity: AlertSeverity;
    category: string;          // e.g. "Contact Risk", "Route", "Comms", "Mission"
    title: string;             // Short operator-facing summary
    detail: string;            // One-sentence elaboration
    relatedContactId?: string; // Optional link to a Contact
    relatedWaypointId?: string; // Optional link to a Waypoint
    isAcknowledged: boolean;
  }
  
  // ─── Decision Episodes ────────────────────────────────────────────────────────
  
  /** A single observable fact supporting a decision */
  export interface EvidencePoint {
    label: string; // Short label (e.g. "TGT-01 CPA")
    value: string; // Observed value (e.g. "0.18 nm — below 0.5 nm threshold")
  }
  
  /**
   * Autonomy decision explanation (hardcoded in Stage 1 mock, synthesised in Stage 3).
   * Implements the Situation → Reason → Confidence → Recommendation format from PRD.
   */
  export interface DecisionEpisode {
    id: string;
    triggerEventId: string | null; // null = ambient / default explanation
    situation: string;
    reason: string;
    confidence: number;       // 0–100
    confidenceLabel: string;  // "High" | "Moderate" | "Low"
    recommendation: string;
    expectedNextStep: string;
    evidence: EvidencePoint[];
    generatedAt: Date;
  }
  
  // ─── Explanation Card (Stage 3 output) ───────────────────────────────────────
  
  /**
   * Synthesised explanation card — output of the Explanation Layer (Stage 3).
   * Replaces DecisionEpisode hardcodes once the synthesiser is wired.
   */
  export interface ExplanationCard {
    id: string;
    timestamp: string;
    whatChanged: string;
    why: string;
    evidence: string[];
    expectedNext: string;
    confidence?: number;           // 0–1
    relatedObjects?: string[];     // IDs of contacts, waypoints, etc.
  }
  
  // ─── Comms ────────────────────────────────────────────────────────────────────
  
  /** Communication link health for a single ownship */
  export interface CommsStatus {
    linkLabel: string;     // Link name (e.g. "RF Primary")
    isStale: boolean;      // True if no recent telemetry contact
    lastContactAt: Date;
    staleSec: number;      // Seconds since last contact
    degraded: boolean;     // True if link is up but degraded
  }
  
  // ─── Telemetry ────────────────────────────────────────────────────────────────
  
  /** Vehicle-level system telemetry */
  export interface VehicleTelemetry {
    vehicleId: string;
    ts: string;
    batteryPct?: number;
    propulsionState?: string;
    powerDrawKw?: number;
    cpuLoadPct?: number;
    sensorHealth?: Record<string, "ok" | "warning" | "critical">;
    subsystemHealth?: Record<string, "ok" | "warning" | "critical">;
  }
  
  // ─── Video / Camera ───────────────────────────────────────────────────────────
  
  /** EO/IR or 360° video camera feed metadata */
  export interface VideoCameraMetadata {
    streamId: string;
    ts: string;
    kind: "eo" | "ir" | "360";
    url?: string;
    camera?: { name?: string; fovDeg?: number };
  }
  
  // ─── Marine Weather (Public Maritime Data) ────────────────────────────────────
  
  /** Sea state description derived from wave height (WMO scale) */
  export type SeaStateLabel =
    | "Calm"
    | "Smooth"
    | "Slight"
    | "Moderate"
    | "Rough"
    | "Very Rough"
    | "High";
  
  /** Marine weather snapshot from a public source (e.g. Open-Meteo Marine API) */
  export interface MarineWeatherData {
    waveHeightM: number;
    waveDirectionDeg: number;
    wavePeriodS: number;
    windSpeedKts: number;
    windDirectionDeg: number;
    seaState: SeaStateLabel;
    fetchedAt: Date;
    source: "open-meteo" | "mock";
  }
  
  // ─── Aggregate Normalised State ───────────────────────────────────────────────
  
  /**
   * Single output type of normalizeRawFeed().
   * Aggregates all canonical sub-types into one snapshot.
   * This is the only data contract the Presentation Layer should depend on.
   */
  export interface NormalizedMissionState {
    ownship: OwnshipState;
    mission: MissionObject;
    contacts: Contact[];
    alerts: AlertEvent[];
    /** Ordered array of decision episodes */
    decisionEpisodes: DecisionEpisode[];
    /**
     * Keyed lookup for fast episode resolution in the UI:
     *   decisionEpisodesByEvent["ev1"] → episode for event ev1
     *   decisionEpisodesByEvent["default"] → ambient explanation
     */
    decisionEpisodesByEvent: Record<string, DecisionEpisode>;
    commsStatus: CommsStatus;
    telemetry?: VehicleTelemetry;
    videoFeeds?: VideoCameraMetadata[];
    lastUpdated: string; // ISO 8601 timestamp
    isStale?: boolean;
  }
  