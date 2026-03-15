// @workspace/types — canonical FleetCommand data model
// Re-exports all canonical types and the normalizeRawFeed function.
// Import from "@workspace/types" everywhere; never re-declare these locally.

export type {
    LatLon,
    OwnshipState,
    ContactType,
    RiskLevel,
    Contact,
    WaypointStatus,
    Waypoint,
    HazardSeverity,
    HazardZone,
    MissionObject,
    AlertSeverity,
    AlertEvent,
    EvidencePoint,
    DecisionEpisode,
    ExplanationCard,
    CommsStatus,
    VehicleTelemetry,
    VideoCameraMetadata,
    SeaStateLabel,
    MarineWeatherData,
    NormalizedMissionState,
  } from "./canonical.js";
  
  export { normalizeRawFeed } from "./normalize.js";
  