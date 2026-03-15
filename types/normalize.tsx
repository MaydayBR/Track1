// ============================================================================
// NORMALIZE RAW FEED
// Adaptive Normalization Layer — the schema firewall between raw upstream data
// and the Presentation Layer.
//
// DESIGN RULES:
//  - Input:  raw: unknown  (no assumptions about upstream schema)
//  - Output: NormalizedMissionState (fully typed; no "any" outside this file)
//  - "any" casts inside this function are the ONE permitted escape hatch.
//  - Missing fields → safe defaults; never throw on partial data.
//  - Stale data flagged after STALE_TTL_MS.
// ============================================================================

import type {
    NormalizedMissionState,
    OwnshipState,
    MissionObject,
    Contact,
    AlertEvent,
    DecisionEpisode,
    CommsStatus,
    Waypoint,
    HazardZone,
    LatLon,
    EvidencePoint,
    VehicleTelemetry,
    VideoCameraMetadata,
  } from "./canonical.js";
  
  /** Data is marked stale after this many milliseconds without an update (5 min) */
  const STALE_TTL_MS = 5 * 60 * 1000;
  
  // ─── Helpers ─────────────────────────────────────────────────────────────────
  
  function isRecord(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  
  function isArray(v: unknown): v is unknown[] {
    return Array.isArray(v);
  }
  
  function getString(obj: Record<string, unknown>, key: string, fallback = ""): string {
    const v = obj[key];
    return typeof v === "string" ? v : fallback;
  }
  
  function getNumber(obj: Record<string, unknown>, key: string, fallback = 0): number {
    const v = obj[key];
    return typeof v === "number" ? v : fallback;
  }
  
  function getNumberOrNull(obj: Record<string, unknown>, key: string): number | null {
    const v = obj[key];
    return typeof v === "number" ? v : null;
  }
  
  function getBoolean(obj: Record<string, unknown>, key: string, fallback = false): boolean {
    const v = obj[key];
    return typeof v === "boolean" ? v : fallback;
  }
  
  function getLatLon(obj: Record<string, unknown>): LatLon {
    if (isRecord(obj.position)) {
      return {
        lat: getNumber(obj.position as Record<string, unknown>, "lat"),
        lon: getNumber(obj.position as Record<string, unknown>, "lon"),
      };
    }
    return {
      lat: getNumber(obj, "lat"),
      lon: getNumber(obj, "lon"),
    };
  }
  
  function getDate(obj: Record<string, unknown>, key: string): Date {
    const v = obj[key];
    if (v instanceof Date) return v;
    if (typeof v === "string" || typeof v === "number") {
      const d = new Date(v);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  }
  
  function getLatLonArray(raw: unknown): LatLon[] {
    if (!isArray(raw)) return [];
    return raw.flatMap((item): LatLon[] => {
      if (!isRecord(item)) return [];
      return [getLatLon(item as Record<string, unknown>)];
    });
  }
  
  // ─── Sub-normalizers ──────────────────────────────────────────────────────────
  
  function normalizeOwnship(raw: unknown): OwnshipState {
    console.log("[FleetCommand:Normalize] normalizeOwnship called");
    const defaults: OwnshipState = {
      id: "ownship-unknown",
      name: "Unknown Vessel",
      position: { lat: 0, lon: 0 },
      headingDeg: 0,
      speedKts: 0,
      depthM: null,
      modeLabel: "UNKNOWN",
      missionPhase: "Unknown",
      fuelPct: 0,
      batteryPct: null,
      health: "ok",
      updatedAt: new Date(),
    };
  
    if (!isRecord(raw)) {
      console.warn("[FleetCommand:Normalize] normalizeOwnship: raw is not an object, using defaults");
      return defaults;
    }
  
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    const health = r.health === "warning" || r.health === "critical" ? r.health : "ok";
  
    return {
      id: getString(r, "id", defaults.id),
      name: getString(r, "name", defaults.name),
      position: getLatLon(r),
      headingDeg: getNumber(r, "headingDeg", defaults.headingDeg),
      speedKts: getNumber(r, "speedKts", defaults.speedKts),
      depthM: getNumberOrNull(r, "depthM"),
      modeLabel: getString(r, "modeLabel", defaults.modeLabel),
      missionPhase: getString(r, "missionPhase", defaults.missionPhase),
      fuelPct: getNumber(r, "fuelPct", defaults.fuelPct),
      batteryPct: getNumberOrNull(r, "batteryPct"),
      health,
      updatedAt: getDate(r, "updatedAt"),
    };
  }
  
  function normalizeWaypoint(raw: unknown): Waypoint | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    const statusRaw = getString(r, "status", "upcoming");
    const status =
      statusRaw === "completed" || statusRaw === "active" || statusRaw === "upcoming"
        ? statusRaw
        : "upcoming";
  
    return {
      id: getString(r, "id", "wp-unknown"),
      sequence: getNumber(r, "sequence", 0),
      position: getLatLon(r),
      label: getString(r, "label", "WP"),
      status,
    };
  }
  
  function normalizeHazardZone(raw: unknown): HazardZone | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    const severityRaw = getString(r, "severity", "warning");
    const severity =
      severityRaw === "critical" || severityRaw === "warning" || severityRaw === "info"
        ? severityRaw
        : "warning";
  
    return {
      id: getString(r, "id", "hz-unknown"),
      label: getString(r, "label", "Hazard Zone"),
      polygon: getLatLonArray(r.polygon),
      severity,
    };
  }
  
  function normalizeMission(raw: unknown): MissionObject {
    console.log("[FleetCommand:Normalize] normalizeMission called");
    const now = new Date();
    const defaults: MissionObject = {
      id: "msn-unknown",
      missionName: "Unknown Mission",
      missionType: "Unknown",
      plannedRoute: [],
      actualTrack: [],
      waypoints: [],
      searchPolygon: null,
      hazardZones: [],
      startedAt: now,
      estimatedEndAt: now,
    };
  
    if (!isRecord(raw)) {
      console.warn("[FleetCommand:Normalize] normalizeMission: raw is not an object, using defaults");
      return defaults;
    }
  
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
  
    const waypoints: Waypoint[] = isArray(r.waypoints)
      ? r.waypoints.flatMap((w: unknown) => {
          const n = normalizeWaypoint(w);
          return n ? [n] : [];
        })
      : [];
  
    const hazardZones: HazardZone[] = isArray(r.hazardZones)
      ? r.hazardZones.flatMap((h: unknown) => {
          const n = normalizeHazardZone(h);
          return n ? [n] : [];
        })
      : [];
  
    const searchPolygon = r.searchPolygon ? getLatLonArray(r.searchPolygon) : null;
  
    console.log("[FleetCommand:Normalize] Mission normalized:", {
      id: r.id,
      waypointCount: waypoints.length,
      hazardZoneCount: hazardZones.length,
      plannedRoutePoints: isArray(r.plannedRoute) ? r.plannedRoute.length : 0,
    });
  
    return {
      id: getString(r, "id", defaults.id),
      missionName: getString(r, "missionName", defaults.missionName),
      missionType: getString(r, "missionType", defaults.missionType),
      plannedRoute: getLatLonArray(r.plannedRoute),
      actualTrack: getLatLonArray(r.actualTrack),
      waypoints,
      searchPolygon,
      hazardZones,
      startedAt: getDate(r, "startedAt"),
      estimatedEndAt: getDate(r, "estimatedEndAt"),
    };
  }
  
  function normalizeContact(raw: unknown): Contact | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
  
    const typeRaw = getString(r, "type", "unknown");
    const type =
      typeRaw === "surface" || typeRaw === "subsurface" || typeRaw === "air"
        ? typeRaw
        : "unknown";
  
    const riskRaw = getString(r, "riskLevel", "nominal");
    const riskLevel =
      riskRaw === "critical" || riskRaw === "elevated" || riskRaw === "nominal" || riskRaw === "none"
        ? riskRaw
        : "nominal";
  
    return {
      id: getString(r, "id", "c-unknown"),
      label: getString(r, "label", "UNK"),
      type,
      position: getLatLon(r),
      headingDeg: getNumber(r, "headingDeg", 0),
      speedKts: getNumber(r, "speedKts", 0),
      riskLevel,
      closestPointOfApproachNm: getNumber(r, "closestPointOfApproachNm", 9.9),
      timeToClosestApproachMin: getNumber(r, "timeToClosestApproachMin", 999),
      classification: getString(r, "classification", "Unknown"),
      source: r.source ?? undefined,
      updatedAt: getDate(r, "updatedAt"),
    };
  }
  
  function normalizeAlertEvent(raw: unknown): AlertEvent | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
  
    const severityRaw = getString(r, "severity", "info");
    const severity =
      severityRaw === "critical" || severityRaw === "warning" ||
      severityRaw === "info" || severityRaw === "nominal"
        ? severityRaw
        : "info";
  
    return {
      id: getString(r, "id", "ev-unknown"),
      timestamp: getDate(r, "timestamp"),
      severity,
      category: getString(r, "category", "System"),
      title: getString(r, "title", "Unknown Event"),
      detail: getString(r, "detail", ""),
      relatedContactId: typeof r.relatedContactId === "string" ? r.relatedContactId : undefined,
      relatedWaypointId: typeof r.relatedWaypointId === "string" ? r.relatedWaypointId : undefined,
      isAcknowledged: getBoolean(r, "isAcknowledged", false),
    };
  }
  
  function normalizeEvidencePoint(raw: unknown): EvidencePoint {
    if (!isRecord(raw)) return { label: "Unknown", value: "—" };
    return {
      label: getString(raw as Record<string, unknown>, "label", "Unknown"),
      value: getString(raw as Record<string, unknown>, "value", "—"),
    };
  }
  
  function normalizeDecisionEpisode(raw: unknown): DecisionEpisode | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
  
    const evidence: EvidencePoint[] | undefined = isArray(r.evidence)
      ? r.evidence.map(normalizeEvidencePoint)
      : undefined;
  
    return {
      id: getString(r, "id", "de-unknown"),
      triggerEventId: typeof r.triggerEventId === "string" ? r.triggerEventId : null,
      situation: getString(r, "situation", "No situation data available."),
      action: getString(r, "action", "No action data available."),
      confidence: getNumber(r, "confidence", 50),
      confidenceLabel: getString(r, "confidenceLabel", "Moderate"),
      generatedAt: getDate(r, "generatedAt"),
      reason: typeof r.reason === "string" ? r.reason : undefined,
      recommendation: typeof r.recommendation === "string" ? r.recommendation : undefined,
      expectedNextStep: typeof r.expectedNextStep === "string" ? r.expectedNextStep : undefined,
      evidence,
    };
  }
  
  function normalizeCommsStatus(raw: unknown): CommsStatus {
    console.log("[FleetCommand:Normalize] normalizeCommsStatus called");
    const defaults: CommsStatus = {
      linkLabel: "Unknown",
      isStale: false,
      lastContactAt: new Date(),
      staleSec: 0,
      degraded: false,
    };
  
    if (!isRecord(raw)) {
      console.warn("[FleetCommand:Normalize] normalizeCommsStatus: raw is not an object, using defaults");
      return defaults;
    }
  
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    return {
      linkLabel: getString(r, "linkLabel", defaults.linkLabel),
      isStale: getBoolean(r, "isStale", defaults.isStale),
      lastContactAt: getDate(r, "lastContactAt"),
      staleSec: getNumber(r, "staleSec", defaults.staleSec),
      degraded: getBoolean(r, "degraded", defaults.degraded),
    };
  }
  
  function normalizeTelemetry(raw: unknown): VehicleTelemetry | undefined {
    if (!isRecord(raw)) return undefined;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    return {
      vehicleId: getString(r, "vehicleId", "unknown"),
      ts: getString(r, "ts", new Date().toISOString()),
      batteryPct: typeof r.batteryPct === "number" ? r.batteryPct : undefined,
      propulsionState: typeof r.propulsionState === "string" ? r.propulsionState : undefined,
      powerDrawKw: typeof r.powerDrawKw === "number" ? r.powerDrawKw : undefined,
      cpuLoadPct: typeof r.cpuLoadPct === "number" ? r.cpuLoadPct : undefined,
      sensorHealth: isRecord(r.sensorHealth) ? (r.sensorHealth as VehicleTelemetry["sensorHealth"]) : undefined,
      subsystemHealth: isRecord(r.subsystemHealth) ? (r.subsystemHealth as VehicleTelemetry["subsystemHealth"]) : undefined,
    };
  }
  
  function normalizeVideoFeed(raw: unknown): VideoCameraMetadata | null {
    if (!isRecord(raw)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;
    const kindRaw = getString(r, "kind", "eo");
    const kind = kindRaw === "ir" || kindRaw === "360" ? kindRaw : "eo";
    return {
      streamId: getString(r, "streamId", "stream-unknown"),
      ts: getString(r, "ts", new Date().toISOString()),
      kind,
      url: typeof r.url === "string" ? r.url : undefined,
      camera: isRecord(r.camera)
        ? {
            name: typeof (r.camera as Record<string, unknown>).name === "string"
              ? (r.camera as Record<string, unknown>).name as string
              : undefined,
            fovDeg: typeof (r.camera as Record<string, unknown>).fovDeg === "number"
              ? (r.camera as Record<string, unknown>).fovDeg as number
              : undefined,
          }
        : undefined,
    };
  }
  
  // ─── Public API ───────────────────────────────────────────────────────────────
  
  /**
   * Normalize an unknown raw feed payload into a fully-typed NormalizedMissionState.
   *
   * This is the ONLY place in the codebase where `unknown` → canonical types
   * conversion is permitted to use internal casts. All downstream code operates
   * exclusively on canonical types.
   *
   * Missing/partial fields receive safe defaults; stale data is flagged when the
   * ownship `updatedAt` exceeds STALE_TTL_MS.
   */
  export function normalizeRawFeed(raw: unknown): NormalizedMissionState {
    console.log("[FleetCommand:Normalize] normalizeRawFeed called");
  
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r: Record<string, unknown> = isRecord(raw) ? (raw as any) : {};
  
    const ownship = normalizeOwnship(r.ownship);
    const mission = normalizeMission(r.mission);
  
    const contacts: Contact[] = isArray(r.contacts)
      ? r.contacts.flatMap((c: unknown) => {
          const n = normalizeContact(c);
          return n ? [n] : [];
        })
      : [];
  
    const alerts: AlertEvent[] = isArray(r.alerts)
      ? r.alerts.flatMap((e: unknown) => {
          const n = normalizeAlertEvent(e);
          return n ? [n] : [];
        })
      : [];
  
    const decisionEpisodes: DecisionEpisode[] = isArray(r.decisionEpisodes)
      ? r.decisionEpisodes.flatMap((d: unknown) => {
          const n = normalizeDecisionEpisode(d);
          return n ? [n] : [];
        })
      : [];
  
    // Build fast-lookup map: { "default": episode, "ev1": episode, ... }
    const rawMap = isRecord(r.decisionEpisodesByEvent)
      ? (r.decisionEpisodesByEvent as Record<string, unknown>)
      : {};
    const decisionEpisodesByEvent: Record<string, DecisionEpisode> = {};
    for (const [key, val] of Object.entries(rawMap)) {
      const ep = normalizeDecisionEpisode(val);
      if (ep) decisionEpisodesByEvent[key] = ep;
    }
  
    const commsStatus = normalizeCommsStatus(r.commsStatus);
    const telemetry = normalizeTelemetry(r.telemetry);
  
    const videoFeeds: VideoCameraMetadata[] | undefined = isArray(r.videoFeeds)
      ? r.videoFeeds.flatMap((v: unknown) => {
          const n = normalizeVideoFeed(v);
          return n ? [n] : [];
        })
      : undefined;
  
    const lastUpdated = new Date().toISOString();
  
    // Mark stale if ownship telemetry is older than TTL
    const ownshipAge = Date.now() - ownship.updatedAt.getTime();
    const isStale = ownshipAge > STALE_TTL_MS;
  
    console.log("[FleetCommand:Normalize] normalizeRawFeed complete:", {
      ownshipId: ownship.id,
      contactCount: contacts.length,
      alertCount: alerts.length,
      episodeCount: decisionEpisodes.length,
      episodeMapKeys: Object.keys(decisionEpisodesByEvent),
      isStale,
    });
  
    return {
      ownship,
      mission,
      contacts,
      alerts,
      decisionEpisodes,
      decisionEpisodesByEvent,
      commsStatus,
      telemetry,
      videoFeeds,
      lastUpdated,
      isStale,
    };
  }
  