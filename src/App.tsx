import { useState, useMemo, useCallback, useEffect } from "react";
import { normalizeRawFeed } from "../types";
import { mockRawFeeds } from "../data/mockMissionState";
import type { NormalizedMissionState, Contact, MarineWeatherData } from "../types";
import { Loader2, AlertTriangle } from "lucide-react";
import MissionMap from "./components/MissionMap";
import EventTimeline from "./components/EventTimeline";
import FleetCommander from "./components/FleetCommander";
import ErrorBoundary from "./components/ErrorBoundary";
import type { MaritimeLayerState, MaritimeLayerKey } from "./services/maritimeLayers";
import { DEFAULT_MARITIME_LAYERS } from "./services/maritimeLayers";
import { fetchAISContacts } from "./services/aisService";
import { fetchMarineWeather } from "./services/weatherService";

// ─── ASV color palette (cyan, lime, orange) ───────────────────────────────────
export const ASV_COLORS = ["#22d3ee", "#a3e635", "#fb923c"] as const;
export const ASV_NAMES = ["UVS-241 SIREN", "UVS-118 TRITON", "UVS-305 AEGIS"] as const;

// ─── Data initialization ──────────────────────────────────────────────────────

type InitResult =
  | { ok: true; states: NormalizedMissionState[] }
  | { ok: false; error: Error };

function initializeAllStates(): InitResult {
  try {
    console.log("[FleetCommand:App] normalizing all ASV feeds", { count: mockRawFeeds.length });
    const states = mockRawFeeds.map((feed, i) => {
      const s = normalizeRawFeed(feed);
      console.log(`[FleetCommand:App] ASV-${i + 1} normalized`, {
        name: s.ownship.name,
        contactCount: s.contacts.length,
        alertCount: s.alerts.length,
      });
      return s;
    });
    console.log("[FleetCommand:App] all ASVs ready", { asvCount: states.length });
    return { ok: true, states };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[FleetCommand:App] normalization failed", {
      message: error.message,
      stack: error.stack,
    });
    return { ok: false, error };
  }
}

// ─── App ──────────────────────────────────────────────────────────────────────

function App() {
  const result = useMemo<InitResult>(initializeAllStates, []);

  // ── Active ASV selection ─────────────────────────────────────────────────
  const [activeAsvIdx, setActiveAsvIdx] = useState(0);

  const handleAsvSelect = useCallback((idx: number) => {
    console.log("[FleetCommand:App] ASV selected", { idx, name: ASV_NAMES[idx] });
    setActiveAsvIdx(idx);
    setSelectedEventId(null);
    setSelectedContactId(null);
  }, []);

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);

  const handleEventSelect = useCallback((eventId: string) => {
    console.log("[FleetCommand:App] event selected", { eventId });
    setSelectedEventId(eventId);
    setSelectedContactId(null);
  }, []);

  const handleContactSelect = useCallback((contactId: string) => {
    console.log("[FleetCommand:App] contact selected", { contactId });
    setSelectedContactId(contactId);
    setSelectedEventId(null);
  }, []);

  // ── Maritime data layer state ───────────────────────────────────────────
  const [maritimeLayers, setMaritimeLayers] =
    useState<MaritimeLayerState>(DEFAULT_MARITIME_LAYERS);
  const [aisContacts, setAisContacts] = useState<Contact[]>([]);
  const [weatherData, setWeatherData] = useState<MarineWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const handleToggleLayer = useCallback((key: MaritimeLayerKey) => {
    console.log("[FleetCommand:App] toggling maritime layer", { key });
    setMaritimeLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Fetch AIS contacts when the layer is toggled on
  useEffect(() => {
    if (!result.ok) return;
    if (!maritimeLayers.aisTraffic) {
      setAisContacts([]);
      return;
    }
    const { lat, lon } = result.states[0].ownship.position;
    console.log("[FleetCommand:App] fetching AIS contacts");
    fetchAISContacts(lat, lon).then((contacts) => {
      console.log("[FleetCommand:App] AIS contacts loaded", { count: contacts.length });
      setAisContacts(contacts);
    });
  }, [maritimeLayers.aisTraffic, result]);

  // Fetch marine weather when the layer is toggled on
  useEffect(() => {
    if (!result.ok) return;
    if (!maritimeLayers.weather) {
      setWeatherData(null);
      return;
    }
    const { lat, lon } = result.states[0].ownship.position;
    setWeatherLoading(true);
    console.log("[FleetCommand:App] fetching marine weather");
    fetchMarineWeather(lat, lon).then((data) => {
      console.log("[FleetCommand:App] marine weather loaded", {
        seaState: data.seaState,
        source: data.source,
      });
      setWeatherData(data);
      setWeatherLoading(false);
    });
  }, [maritimeLayers.weather, result]);

  // ── Normalization error fallback ──────────────────────────────────────────
  if (!result.ok) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-950 text-gray-100 gap-4">
        <AlertTriangle className="w-12 h-12 text-red-400" />
        <h1 className="text-lg font-semibold">Failed to Load Mission Data</h1>
        <p className="text-sm text-gray-400 max-w-md text-center">
          The normalization layer could not parse the upstream feed. This
          typically indicates a schema mismatch in the raw data source.
        </p>
        <pre className="text-xs text-red-300 bg-red-950/40 px-4 py-2 rounded max-w-lg overflow-x-auto">
          {result.error.message}
        </pre>
      </div>
    );
  }

  const { states } = result;
  const activeState = states[activeAsvIdx];
  const hasCommsIssue =
    activeState.commsStatus.isStale || activeState.commsStatus.degraded;

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* Telemetry Bar — shows active ASV */}
      <ErrorBoundary panelName="TelemetryBar">
        <TelemetryBar
          state={activeState}
          activeAsvIdx={activeAsvIdx}
          asvCount={states.length}
          onAsvSelect={handleAsvSelect}
        />
      </ErrorBoundary>

      {/* Comms Banner — only shown when degraded */}
      {hasCommsIssue && (
        <ErrorBoundary panelName="CommsBanner">
          <CommsBanner commsStatus={activeState.commsStatus} />
        </ErrorBoundary>
      )}

      {/* Main panels */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Mission Map — 60% width, shows ALL ASVs */}
        <div className="w-3/5 min-w-0 border-r border-gray-700 overflow-hidden">
          <ErrorBoundary panelName="MissionMap">
            <MissionMap
              state={activeState}
              allAsvStates={states}
              activeAsvIdx={activeAsvIdx}
              selectedContactId={selectedContactId}
              selectedEventId={selectedEventId}
              onContactSelect={handleContactSelect}
              maritimeLayers={maritimeLayers}
              onToggleLayer={handleToggleLayer}
              aisContacts={aisContacts}
              weatherData={weatherData}
              weatherLoading={weatherLoading}
            />
          </ErrorBoundary>
        </div>

        {/* Right column — Fleet Commander + Event Timeline */}
        <div className="w-2/5 min-w-0 flex flex-col overflow-hidden">
          {/* Fleet Commander — top 55% */}
          <div className="flex-[55] min-h-0 border-b border-gray-700 overflow-hidden">
            <ErrorBoundary panelName="FleetCommander">
              <FleetCommander
                state={activeState}
                selectedEventId={selectedEventId}
                selectedContactId={selectedContactId}
              />
            </ErrorBoundary>
          </div>

          {/* Event Timeline — bottom 45% */}
          <div className="flex-[45] min-h-0 overflow-hidden">
            <ErrorBoundary panelName="EventTimeline">
              <EventTimeline
                alerts={activeState.alerts}
                selectedEventId={selectedEventId}
                onEventSelect={handleEventSelect}
              />
            </ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Telemetry Bar ────────────────────────────────────────────────────────────

function TelemetryBar({
  state,
  activeAsvIdx,
  asvCount,
  onAsvSelect,
}: {
  state: NormalizedMissionState;
  activeAsvIdx: number;
  asvCount: number;
  onAsvSelect: (idx: number) => void;
}) {
  const o = state.ownship;

  const healthColor =
    o.health === "critical"
      ? "bg-red-500"
      : o.health === "warning"
        ? "bg-amber-500"
        : "bg-cyan-400";

  const updatedStr = safeTimeStr(o.updatedAt);

  return (
    <div className="flex items-center bg-gray-900 border-b border-gray-700 shrink-0 text-xs font-mono text-gray-100">
      {/* ASV selector tabs */}
      <div className="flex items-stretch shrink-0 border-r border-gray-700">
        {Array.from({ length: asvCount }, (_, i) => (
          <button
            key={i}
            onClick={() => onAsvSelect(i)}
            className={`px-3 h-10 font-semibold uppercase tracking-wide transition-colors whitespace-nowrap ${
              i === activeAsvIdx
                ? "text-gray-900 bg-opacity-100"
                : "text-gray-400 hover:text-gray-200"
            }`}
            style={
              i === activeAsvIdx
                ? { backgroundColor: ASV_COLORS[i], color: "#0f172a" }
                : { borderRight: i < asvCount - 1 ? "1px solid #374151" : undefined }
            }
            title={ASV_NAMES[i]}
          >
            ASV-{i + 1}
          </button>
        ))}
      </div>

      {/* Telemetry fields */}
      <div className="flex items-center gap-3 px-4 overflow-x-auto whitespace-nowrap">
        <span className="font-semibold uppercase tracking-wide" style={{ color: ASV_COLORS[activeAsvIdx] }}>
          {o.name}
        </span>
        <Divider />
        <span className="text-gray-400">MODE</span>
        <span>{o.modeLabel}</span>
        <Divider />
        <span className="text-gray-400">PHASE</span>
        <span>{o.missionPhase}</span>
        <Divider />
        <span className="text-gray-400">SPD</span>
        <span>{o.speedKts.toFixed(1)} kts</span>
        <Divider />
        <span className="text-gray-400">HDG</span>
        <span>{String(Math.round(o.headingDeg)).padStart(3, "0")}°</span>
        <Divider />
        <span className="text-gray-400">FUEL</span>
        <span>{o.fuelPct}%</span>
        {o.batteryPct !== null && (
          <>
            <Divider />
            <span className="text-gray-400">BAT</span>
            <span>{o.batteryPct}%</span>
          </>
        )}
        <Divider />
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${healthColor}`}
          title={`Health: ${o.health ?? "ok"}`}
        />
        <Divider />
        <span className="text-gray-500">{updatedStr}</span>
      </div>
    </div>
  );
}

function Divider() {
  return <span className="text-gray-600 select-none">·</span>;
}

// ─── Comms Banner ─────────────────────────────────────────────────────────────

function CommsBanner({
  commsStatus,
}: {
  commsStatus: NormalizedMissionState["commsStatus"];
}) {
  const lastStr = safeTimeStr(commsStatus.lastContactAt);
  return (
    <div className="bg-amber-900/50 text-amber-300 text-xs px-4 py-1 flex items-center gap-2 shrink-0">
      <span>⚠</span>
      <span className="font-semibold">COMMS DEGRADED</span>
      <span>—</span>
      <span>{commsStatus.linkLabel}</span>
      {commsStatus.degraded && <span>· link degraded</span>}
      {commsStatus.isStale && (
        <span>
          · stale {commsStatus.staleSec}s · Last heard: {lastStr}
        </span>
      )}
    </div>
  );
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function safeTimeStr(date: Date | undefined | null): string {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return "—";
  return date.toISOString().substring(11, 19) + " UTC";
}

// ─── Loading fallback (exported for potential use in main.tsx Suspense) ──────

export function LoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-950 text-gray-100 gap-4">
      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      <p className="text-sm text-gray-400">Loading mission data…</p>
    </div>
  );
}

export default App;
