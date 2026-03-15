// ============================================================================
// AIS TRAFFIC SERVICE
// Provides AIS-style vessel contacts as a public maritime data overlay.
//
// CURRENT: Returns realistic mock AIS data for the Virginia Capes area.
// FUTURE:  Swap fetchAISContacts() internals for a real API (MarineTraffic,
//          AISHub, Spire, etc.) without changing the caller interface.
//
// Contacts returned use the canonical Contact type with source: "ais".
// They render as a separate layer on the map, distinct from mission contacts.
// ============================================================================

import type { Contact } from "../../types";

const LOG = "[FleetCommand:AIS]";

/**
 * Generates mock AIS contacts near a given position.
 * The data simulates realistic traffic for the Virginia Capes TSS (Traffic
 * Separation Scheme) — one of the busiest shipping lanes on the US East Coast.
 */
function generateMockAISContacts(
  centerLat: number,
  centerLon: number
): Contact[] {
  console.log(LOG, "generating mock AIS contacts", { centerLat, centerLon });

  const now = new Date();

  const contacts: Contact[] = [
    {
      id: "ais-001",
      label: "MAERSK EMERALD",
      type: "surface",
      position: { lat: centerLat + 0.06, lon: centerLon + 0.08 },
      headingDeg: 225,
      speedKts: 14.2,
      riskLevel: "nominal",
      closestPointOfApproachNm: 2.4,
      timeToClosestApproachMin: 45,
      classification: "Container Ship",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-002",
      label: "NORDIC SPIRIT",
      type: "surface",
      position: { lat: centerLat - 0.04, lon: centerLon - 0.1 },
      headingDeg: 42,
      speedKts: 11.8,
      riskLevel: "nominal",
      closestPointOfApproachNm: 3.1,
      timeToClosestApproachMin: 72,
      classification: "Crude Oil Tanker",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-003",
      label: "MISS JENNY",
      type: "surface",
      position: { lat: centerLat + 0.02, lon: centerLon - 0.07 },
      headingDeg: 165,
      speedKts: 4.5,
      riskLevel: "none",
      closestPointOfApproachNm: 1.8,
      timeToClosestApproachMin: 38,
      classification: "Fishing Vessel",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-004",
      label: "CAPE HENRY TUG",
      type: "surface",
      position: { lat: centerLat - 0.03, lon: centerLon + 0.05 },
      headingDeg: 310,
      speedKts: 6.1,
      riskLevel: "none",
      closestPointOfApproachNm: 4.2,
      timeToClosestApproachMin: 90,
      classification: "Tug",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-005",
      label: "PILOT VA-7",
      type: "surface",
      position: { lat: centerLat + 0.035, lon: centerLon + 0.04 },
      headingDeg: 88,
      speedKts: 18.5,
      riskLevel: "nominal",
      closestPointOfApproachNm: 1.2,
      timeToClosestApproachMin: 22,
      classification: "Pilot Vessel",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-006",
      label: "ATLANTIC DAWN",
      type: "surface",
      position: { lat: centerLat - 0.07, lon: centerLon + 0.12 },
      headingDeg: 195,
      speedKts: 12.0,
      riskLevel: "nominal",
      closestPointOfApproachNm: 5.0,
      timeToClosestApproachMin: 110,
      classification: "Bulk Carrier",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-007",
      label: "SEA BREEZE",
      type: "surface",
      position: { lat: centerLat + 0.015, lon: centerLon + 0.11 },
      headingDeg: 270,
      speedKts: 5.8,
      riskLevel: "none",
      closestPointOfApproachNm: 3.5,
      timeToClosestApproachMin: 55,
      classification: "Sailing Vessel",
      source: "ais",
      updatedAt: now,
    },
    {
      id: "ais-008",
      label: "CHESAPEAKE BAY F/V",
      type: "surface",
      position: { lat: centerLat - 0.05, lon: centerLon - 0.04 },
      headingDeg: 130,
      speedKts: 3.2,
      riskLevel: "none",
      closestPointOfApproachNm: 2.0,
      timeToClosestApproachMin: 65,
      classification: "Fishing Vessel",
      source: "ais",
      updatedAt: now,
    },
  ];

  console.log(LOG, "mock AIS contacts generated", { count: contacts.length });
  return contacts;
}

/**
 * Fetch AIS contacts near a position within a given radius.
 *
 * CURRENT: returns mock data.
 * TO USE A REAL API: replace the body of this function with an HTTP call to
 * your AIS provider (e.g. MarineTraffic, AISHub, Spire Maritime) and map
 * the response into Contact[]. The caller doesn't need to change.
 */
export async function fetchAISContacts(
  centerLat: number,
  centerLon: number,
  _radiusNm = 15
): Promise<Contact[]> {
  console.log(LOG, "fetchAISContacts called", {
    centerLat,
    centerLon,
    _radiusNm,
  });

  // ── Real API placeholder ─────────────────────────────────────────────────
  // Example for MarineTraffic or AISHub:
  //
  // const res = await fetch(
  //   `https://api.example.com/ais?lat=${centerLat}&lon=${centerLon}&radius=${_radiusNm}`,
  //   { headers: { Authorization: `Bearer ${API_KEY}` } }
  // );
  // const data = await res.json();
  // return data.vessels.map(mapAISResponseToContact);
  // ─────────────────────────────────────────────────────────────────────────

  return generateMockAISContacts(centerLat, centerLon);
}
