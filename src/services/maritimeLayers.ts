// ============================================================================
// MARITIME LAYER CONFIGURATION
// Manages which publicly available maritime data sources are enabled.
//
// Three sources aligned with Saronic Hackathon Track #1:
//   1. Nautical Charts — OpenSeaMap seamark overlay tiles
//   2. AIS Traffic     — Nearby vessel traffic (mock; swappable for real API)
//   3. Marine Weather  — Wave/wind conditions (Open-Meteo Marine API + fallback)
//
// All layers are OFF by default and can be independently toggled.
// ============================================================================

console.log("[FleetCommand:MaritimeLayers] module loaded");

export interface MaritimeLayerState {
  nauticalCharts: boolean;
  aisTraffic: boolean;
  weather: boolean;
}

export type MaritimeLayerKey = keyof MaritimeLayerState;

export const DEFAULT_MARITIME_LAYERS: MaritimeLayerState = {
  nauticalCharts: false,
  aisTraffic: false,
  weather: false,
};

export const LAYER_META: Record<
  MaritimeLayerKey,
  { label: string; description: string; source: string }
> = {
  nauticalCharts: {
    label: "Nautical Charts",
    description: "OpenSeaMap seamark overlay (buoys, lights, channels)",
    source: "OpenSeaMap (openseamap.org)",
  },
  aisTraffic: {
    label: "AIS Traffic",
    description: "Nearby vessel traffic from AIS transponders",
    source: "Mock data (plug in MarineTraffic / AISHub for live)",
  },
  weather: {
    label: "Marine Weather",
    description: "Wave height, wind speed, sea state",
    source: "Open-Meteo Marine API (open-meteo.com)",
  },
};

/** OpenSeaMap seamark tile URL template for Leaflet */
export const OPENSEAMAP_TILE_URL =
  "https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png";
