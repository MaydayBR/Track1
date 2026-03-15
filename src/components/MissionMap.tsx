import { useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import type { NormalizedMissionState, Contact, MarineWeatherData } from "../../types";
import type { MaritimeLayerState, MaritimeLayerKey } from "../services/maritimeLayers";
import { OPENSEAMAP_TILE_URL } from "../services/maritimeLayers";
import MapLayerControls from "./MapLayerControls";
import { ASV_COLORS } from "../App";

interface MissionMapProps {
  state: NormalizedMissionState;
  allAsvStates: NormalizedMissionState[];
  activeAsvIdx: number;
  selectedContactId: string | null;
  selectedEventId: string | null;
  onContactSelect: (contactId: string) => void;
  maritimeLayers: MaritimeLayerState;
  onToggleLayer: (key: MaritimeLayerKey) => void;
  aisContacts: Contact[];
  weatherData: MarineWeatherData | null;
  weatherLoading: boolean;
}

// ─── Color palettes ───────────────────────────────────────────────────────────

const RISK_COLOR: Record<string, string> = {
  critical: "#f87171", // red-400
  elevated: "#fbbf24", // amber-400
  nominal: "#4ade80", // green-400
  none: "#94a3b8", // gray-400
};

const HEALTH_FILL: Record<string, string> = {
  ok: "#22d3ee", // cyan-400
  warning: "#fbbf24", // amber-400
  critical: "#f87171", // red-400
};

// ─── Icon builders ────────────────────────────────────────────────────────────

function ownshipIcon(headingDeg: number, health: string, overrideColor?: string): L.DivIcon {
  const color = overrideColor ?? (HEALTH_FILL[health] ?? "#22d3ee");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"
         style="transform:rotate(${headingDeg}deg);overflow:visible;">
      <polygon points="16,2 22,28 16,24 10,28"
               fill="${color}" stroke="#0f172a" stroke-width="1.5"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function inactiveOwnshipIcon(headingDeg: number, color: string): L.DivIcon {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 32 32"
         style="transform:rotate(${headingDeg}deg);overflow:visible;">
      <polygon points="16,2 22,28 16,24 10,28"
               fill="${color}" fill-opacity="0.55" stroke="#0f172a" stroke-width="1.5"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function contactIcon(
  contact: Contact,
  isSelected: boolean,
  isEventLinked: boolean
): L.DivIcon {
  const color = RISK_COLOR[contact.riskLevel] ?? "#94a3b8";
  const isHighlighted = isSelected || isEventLinked;
  const size = isHighlighted ? 20 : 14;
  const ringColor = isSelected ? "#06b6d4" : "#f59e0b";
  const ring = isHighlighted
    ? `<circle cx="10" cy="10" r="9" fill="none" stroke="${ringColor}" stroke-width="2"/>`
    : "";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size + 8}" height="${size + 8}" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7" fill="${color}" fill-opacity="0.85" stroke="#0f172a" stroke-width="1.5"/>
      ${ring}
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [size + 8, size + 8],
    iconAnchor: [(size + 8) / 2, (size + 8) / 2],
  });
}

function waypointIcon(status: string): L.DivIcon {
  const fill =
    status === "completed"
      ? "#64748b"
      : status === "active"
        ? "#06b6d4"
        : "#475569";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14">
      <polygon points="7,1 13,7 7,13 1,7"
               fill="${fill}" stroke="#0f172a" stroke-width="1"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

// ─── AIS-specific icon (smaller, distinct from mission contacts) ─────────────

function aisIcon(contact: Contact): L.DivIcon {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"
         style="transform:rotate(${contact.headingDeg}deg);overflow:visible;">
      <polygon points="8,2 12,13 8,11 4,13"
               fill="#60a5fa" fill-opacity="0.7" stroke="#1e3a5f" stroke-width="1"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MissionMap({
  state,
  allAsvStates,
  activeAsvIdx,
  selectedContactId,
  selectedEventId,
  onContactSelect,
  maritimeLayers,
  onToggleLayer,
  aisContacts,
  weatherData,
  weatherLoading,
}: MissionMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<L.Layer[]>([]);
  const contactMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const seamarkLayerRef = useRef<L.TileLayer | null>(null);

  // Store callback in a ref so the overlay effect never depends on it.
  // This eliminates unnecessary layer rebuilds when the parent re-renders.
  const onContactSelectRef = useRef(onContactSelect);
  onContactSelectRef.current = onContactSelect;

  const centerOnOwnship = useCallback(() => {
    if (mapRef.current) {
      const { lat, lon } = state.ownship.position;
      console.log("[FleetCommand:Map] centering on ownship", { lat, lon });
      mapRef.current.setView([lat, lon], mapRef.current.getZoom());
    }
  }, [state.ownship.position]);

  // ── Initialize Leaflet map once ─────────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    console.log("[FleetCommand:Map] initializing Leaflet map");

    const { lat, lon } = state.ownship.position;
    const map = L.map(mapContainerRef.current, {
      center: [lat, lon],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    mapRef.current = map;
    console.log("[FleetCommand:Map] Leaflet map initialized at", { lat, lon });

    return () => {
      console.log("[FleetCommand:Map] destroying map");
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Toggle OpenSeaMap nautical chart overlay ────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (maritimeLayers.nauticalCharts && !seamarkLayerRef.current) {
      console.log("[FleetCommand:Map] adding OpenSeaMap seamark tile layer");
      seamarkLayerRef.current = L.tileLayer(OPENSEAMAP_TILE_URL, {
        attribution: '&copy; <a href="https://www.openseamap.org">OpenSeaMap</a>',
        maxZoom: 18,
        opacity: 0.85,
      }).addTo(map);
    } else if (!maritimeLayers.nauticalCharts && seamarkLayerRef.current) {
      console.log("[FleetCommand:Map] removing OpenSeaMap seamark tile layer");
      map.removeLayer(seamarkLayerRef.current);
      seamarkLayerRef.current = null;
    }
  }, [maritimeLayers.nauticalCharts]);

  // ── Render overlays when state or selection changes ─────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const eventLinkedContactId = selectedEventId
      ? (state.alerts.find((a) => a.id === selectedEventId)
          ?.relatedContactId ?? null)
      : null;

    console.log("[FleetCommand:Map] rendering overlays", {
      contactCount: state.contacts.length,
      asvCount: allAsvStates.length,
      activeAsvIdx,
      selectedContactId,
      selectedEventId,
      eventLinkedContactId,
    });

    // Remove previous layers
    layersRef.current.forEach((l) => map.removeLayer(l));
    layersRef.current = [];
    contactMarkersRef.current.clear();

    const layers: L.Layer[] = [];
    const { mission, ownship, contacts } = state;

    // 0. Inactive ASV actual tracks (faint, color-coded)
    allAsvStates.forEach((asvState, idx) => {
      if (idx === activeAsvIdx) return;
      if (asvState.mission.actualTrack.length < 2) return;
      const color = ASV_COLORS[idx] ?? "#94a3b8";
      const trackLine = L.polyline(
        asvState.mission.actualTrack.map((p) => [p.lat, p.lon] as [number, number]),
        { color, weight: 1.5, opacity: 0.4, dashArray: "4 4" }
      ).addTo(map);
      layers.push(trackLine);
    });

    // 1. Mission polygon (search area)
    if (mission.searchPolygon && mission.searchPolygon.length >= 3) {
      const poly = L.polygon(
        mission.searchPolygon.map(
          (p) => [p.lat, p.lon] as [number, number]
        ),
        { color: "#6366f1", weight: 1.5, fillOpacity: 0.07 }
      ).addTo(map);
      layers.push(poly);
    }

    // 2. Hazard zones
    for (const hz of mission.hazardZones) {
      if (hz.polygon.length < 3) continue;
      const poly = L.polygon(
        hz.polygon.map((p) => [p.lat, p.lon] as [number, number]),
        {
          color: "#ef4444",
          weight: 1.5,
          dashArray: "6 4",
          fillColor: "#ef4444",
          fillOpacity: 0.12,
        }
      ).addTo(map);
      poly.bindTooltip(hz.label, { permanent: false, direction: "center" });
      layers.push(poly);
    }

    // 3. Planned route (dashed indigo)
    if (mission.plannedRoute.length > 1) {
      const line = L.polyline(
        mission.plannedRoute.map(
          (p) => [p.lat, p.lon] as [number, number]
        ),
        { color: "#818cf8", weight: 2, dashArray: "8 5", opacity: 0.7 }
      ).addTo(map);
      layers.push(line);
    }

    // 4. Actual track (solid cyan)
    if (mission.actualTrack.length > 1) {
      const line = L.polyline(
        mission.actualTrack.map(
          (p) => [p.lat, p.lon] as [number, number]
        ),
        { color: "#22d3ee", weight: 2.5, opacity: 0.85 }
      ).addTo(map);
      layers.push(line);
    }

    // 5. Waypoints
    for (const wp of mission.waypoints) {
      const marker = L.marker([wp.position.lat, wp.position.lon], {
        icon: waypointIcon(wp.status),
      }).addTo(map);
      marker.bindTooltip(`${wp.label} (${wp.status})`, {
        direction: "top",
      });
      layers.push(marker);
    }

    // 6. Contacts
    for (const contact of contacts) {
      const isSelected = contact.id === selectedContactId;
      const isEventLinked = contact.id === eventLinkedContactId;
      const marker = L.marker(
        [contact.position.lat, contact.position.lon],
        { icon: contactIcon(contact, isSelected, isEventLinked) }
      ).addTo(map);

      const popupContent = `
        <div style="font-family:monospace;font-size:12px;line-height:1.6;">
          <strong style="color:${RISK_COLOR[contact.riskLevel] ?? "#94a3b8"}">${contact.label}</strong><br/>
          <span>Type: ${contact.type} · ${contact.classification}</span><br/>
          <span>Risk: <strong>${contact.riskLevel.toUpperCase()}</strong></span><br/>
          <span>CPA: ${contact.closestPointOfApproachNm.toFixed(2)} nm</span><br/>
          <span>TCPA: ${contact.timeToClosestApproachMin.toFixed(1)} min</span><br/>
          <span>SPD: ${contact.speedKts.toFixed(1)} kts · HDG: ${contact.headingDeg}°</span>
        </div>`;

      marker.bindPopup(popupContent);
      marker.on("click", () => {
        console.log("[FleetCommand:Map] contact selected", {
          id: contact.id,
          label: contact.label,
          riskLevel: contact.riskLevel,
        });
        onContactSelectRef.current(contact.id);
        marker.openPopup();
      });

      contactMarkersRef.current.set(contact.id, marker);
      layers.push(marker);
    }

    // 6b. AIS traffic contacts (separate layer, smaller blue markers)
    if (maritimeLayers.aisTraffic && aisContacts.length > 0) {
      console.log("[FleetCommand:Map] rendering AIS traffic layer", {
        count: aisContacts.length,
      });
      for (const ais of aisContacts) {
        const marker = L.marker([ais.position.lat, ais.position.lon], {
          icon: aisIcon(ais),
          zIndexOffset: -100,
        }).addTo(map);

        const popupContent = `
          <div style="font-family:monospace;font-size:11px;line-height:1.5;">
            <strong style="color:#60a5fa">${ais.label}</strong>
            <span style="color:#94a3b8;font-size:10px;"> AIS</span><br/>
            <span>${ais.classification}</span><br/>
            <span>SPD: ${ais.speedKts.toFixed(1)} kts · HDG: ${ais.headingDeg}°</span><br/>
            <span>CPA: ${ais.closestPointOfApproachNm.toFixed(1)} nm · TCPA: ${ais.timeToClosestApproachMin.toFixed(0)} min</span>
          </div>`;
        marker.bindPopup(popupContent);
        marker.bindTooltip(ais.label, { direction: "top", offset: [0, -6] });
        layers.push(marker);
      }
    }

    // 7. Inactive ASV ownships (rendered below active one)
    allAsvStates.forEach((asvState, idx) => {
      if (idx === activeAsvIdx) return; // skip active — rendered last
      const asv = asvState.ownship;
      const color = ASV_COLORS[idx] ?? "#94a3b8";
      const marker = L.marker(
        [asv.position.lat, asv.position.lon],
        {
          icon: inactiveOwnshipIcon(asv.headingDeg, color),
          zIndexOffset: 900,
        }
      ).addTo(map);
      marker.bindTooltip(
        `ASV-${idx + 1} ${asv.name} · ${asv.speedKts.toFixed(1)} kts · ${asv.headingDeg}° · ${asv.modeLabel}`,
        { permanent: false, direction: "top" }
      );
      layers.push(marker);
    });

    // Active ownship (always on top)
    const ownshipMarker = L.marker(
      [ownship.position.lat, ownship.position.lon],
      {
        icon: ownshipIcon(ownship.headingDeg, ownship.health ?? "ok", ASV_COLORS[activeAsvIdx]),
        zIndexOffset: 1000,
      }
    ).addTo(map);
    ownshipMarker.bindTooltip(
      `ASV-${activeAsvIdx + 1} ${ownship.name} · ${ownship.speedKts.toFixed(1)} kts · ${ownship.headingDeg}° · ${ownship.modeLabel}`,
      { permanent: false, direction: "top" }
    );
    layers.push(ownshipMarker);

    layersRef.current = layers;

    // Auto-open popup for event-linked contact to draw operator attention
    if (eventLinkedContactId) {
      const linkedMarker =
        contactMarkersRef.current.get(eventLinkedContactId);
      if (linkedMarker) {
        linkedMarker.openPopup();
        console.log(
          "[FleetCommand:Map] opened popup for event-linked contact",
          { contactId: eventLinkedContactId }
        );
      }
    }

    console.log("[FleetCommand:Map] overlays rendered", {
      layerCount: layers.length,
    });
  }, [state, allAsvStates, activeAsvIdx, selectedContactId, selectedEventId, maritimeLayers.aisTraffic, aisContacts]);

  return (
    <div className="relative w-full h-full">
      {/* Panel header */}
      <div className="absolute top-0 left-0 right-0 z-[1000] flex items-center justify-between px-3 py-1.5 bg-gray-900/80 backdrop-blur-sm border-b border-gray-700">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Mission Map
          </span>
          {allAsvStates.map((s, i) => (
            <span
              key={i}
              className="text-xs font-mono px-1.5 py-0.5 rounded"
              style={{
                color: ASV_COLORS[i],
                border: `1px solid ${ASV_COLORS[i]}`,
                opacity: i === activeAsvIdx ? 1 : 0.5,
                backgroundColor: i === activeAsvIdx ? `${ASV_COLORS[i]}20` : "transparent",
              }}
              title={s.ownship.name}
            >
              ASV-{i + 1}
            </span>
          ))}
        </div>
        <button
          onClick={centerOnOwnship}
          className="text-xs text-cyan-400 hover:text-cyan-300 font-mono px-2 py-0.5 rounded border border-gray-600 hover:border-cyan-600 transition-colors"
          title="Center on active ownship"
        >
          ⊙ CENTER
        </button>
      </div>

      {/* Leaflet map container */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Maritime layer controls (top-right) */}
      <MapLayerControls
        layers={maritimeLayers}
        onToggle={onToggleLayer}
        aisCount={aisContacts.length}
        weatherData={weatherData}
        weatherLoading={weatherLoading}
      />

      {/* Legend */}
      <div className="absolute bottom-4 left-3 z-[1000] bg-gray-900/90 border border-gray-700 rounded px-3 py-2 text-xs space-y-1">
        <div className="text-gray-400 font-semibold uppercase tracking-wider mb-1">
          Legend
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-400 inline-block" />
          <span className="text-gray-300">Critical contact</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
          <span className="text-gray-300">Elevated contact</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-400 inline-block" />
          <span className="text-gray-300">Nominal contact</span>
        </div>
        {maritimeLayers.aisTraffic && (
          <div className="flex items-center gap-2">
            <span className="w-0 h-0 inline-block border-l-[6px] border-r-[6px] border-b-[10px] border-l-transparent border-r-transparent border-b-blue-400 opacity-70" />
            <span className="text-gray-300">AIS traffic</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 bg-cyan-400 inline-block" />
          <span className="text-gray-300">Actual track</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 bg-indigo-400 inline-block border-dashed border-t border-indigo-400" />
          <span className="text-gray-300">Planned route</span>
        </div>
      </div>
    </div>
  );
}
