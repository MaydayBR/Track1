import { useState, useMemo, useCallback, useEffect } from "react";
import { normalizeRawFeed } from "../types";
import { mockRawFeed } from "../data/mockMissionState";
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

// ─── Data initialization ──────────────────────────────────────────────────────

type InitResult =
  | { ok: true; state: NormalizedMissionState }
  | { ok: false; error: Error };

function initializeState(): InitResult {
  try {
    console.log("[FleetCommand:App] normalizing mock feed");
    const normalized = normalizeRawFeed(mockRawFeed);
    console.log("[FleetCommand:App] init", {
      contactCount: normalized.contacts.length,
      alertCount: normalized.alerts.length,
      episodeKeys: Object.keys(normalized.decisionEpisodesByEvent),
    });
    return { ok: true, state: normalized };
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
  const result = useMemo<InitResult>(initializeState, []);

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    null
  );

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
    if (!maritimeLayers.aisTraffic || !result.ok) {
      if (!maritimeLayers.aisTraffic) setAisContacts([]);
      return;
    }
    const { lat, lon } = result.state.ownship.position;
    console.log("[FleetCommand:App] fetching AIS contacts");
    fetchAISContacts(lat, lon).then((contacts) => {
      console.log("[FleetCommand:App] AIS contacts loaded", {
        count: contacts.length,
      });
      setAisContacts(contacts);
    });
  }, [maritimeLayers.aisTraffic, result]);

  // Fetch marine weather when the layer is toggled on
  useEffect(() => {
    if (!maritimeLayers.weather || !result.ok) {
      if (!maritimeLayers.weather) setWeatherData(null);
      return;
    }
    const { lat, lon } = result.state.ownship.position;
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

  const { state } = result;

  const hasCommsIssue =
    state.commsStatus.isStale || state.commsStatus.degraded;

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 overflow-hidden">
      {/* Telemetry Bar */}
      <ErrorBoundary panelName="TelemetryBar">
        <TelemetryBar state={state} />
      </ErrorBoundary>

      {/* Comms Banner — only shown when degraded */}
      {hasCommsIssue && (
        <ErrorBoundary panelName="CommsBanner">
          <CommsBanner commsStatus={state.commsStatus} />
        </ErrorBoundary>
      )}

      {/* Main panels */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Mission Map — 60% width */}
        <div className="w-3/5 min-w-0 border-r border-gray-700 overflow-hidden">
          <ErrorBoundary panelName="MissionMap">
            <MissionMap
              state={state}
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
                state={state}
                selectedEventId={selectedEventId}
                selectedContactId={selectedContactId}
              />
            </ErrorBoundary>
          </div>

          {/* Event Timeline — bottom 45% */}
          <div className="flex-[45] min-h-0 overflow-hidden">
            <ErrorBoundary panelName="EventTimeline">
              <EventTimeline
                alerts={state.alerts}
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

function TelemetryBar({ state }: { state: NormalizedMissionState }) {
  const o = state.ownship;

  const healthColor =
    o.health === "critical"
      ? "bg-red-500"
      : o.health === "warning"
        ? "bg-amber-500"
        : "bg-cyan-400";

  const updatedStr = safeTimeStr(o.updatedAt);

  return (
    <div className="h-10 flex items-center px-4 gap-3 bg-gray-900 border-b border-gray-700 shrink-0 text-xs font-mono text-gray-100 overflow-x-auto whitespace-nowrap">
      <span className="font-semibold text-cyan-400 uppercase tracking-wide">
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
