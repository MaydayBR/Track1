import type { MarineWeatherData } from "../../types";
import type {
  MaritimeLayerState,
  MaritimeLayerKey,
} from "../services/maritimeLayers";
import { LAYER_META } from "../services/maritimeLayers";
import { degreesToCardinal } from "../services/weatherService";
import { Layers, Wind, Ship, Map as MapIcon } from "lucide-react";
import { useState } from "react";

const LOG = "[FleetCommand:MapLayerControls]";

interface MapLayerControlsProps {
  layers: MaritimeLayerState;
  onToggle: (key: MaritimeLayerKey) => void;
  aisCount: number;
  weatherData: MarineWeatherData | null;
  weatherLoading: boolean;
}

const LAYER_ICONS: Record<MaritimeLayerKey, React.ReactNode> = {
  nauticalCharts: <MapIcon className="w-3.5 h-3.5" />,
  aisTraffic: <Ship className="w-3.5 h-3.5" />,
  weather: <Wind className="w-3.5 h-3.5" />,
};

export default function MapLayerControls({
  layers,
  onToggle,
  aisCount,
  weatherData,
  weatherLoading,
}: MapLayerControlsProps) {
  const [expanded, setExpanded] = useState(false);

  const activeCount = Object.values(layers).filter(Boolean).length;

  console.log(LOG, "render", { expanded, activeCount });

  return (
    <div className="absolute top-12 right-3 z-[1000]">
      {/* Toggle button */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-900/90 border border-gray-600 hover:border-cyan-600 rounded text-xs text-gray-300 hover:text-cyan-300 transition-colors"
        title="Maritime Data Layers"
      >
        <Layers className="w-3.5 h-3.5" />
        <span className="font-semibold uppercase tracking-wider">Layers</span>
        {activeCount > 0 && (
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-cyan-900 text-cyan-300 text-[10px] font-mono leading-none">
            {activeCount}
          </span>
        )}
      </button>

      {/* Expanded panel */}
      {expanded && (
        <div className="mt-1 bg-gray-900/95 border border-gray-700 rounded p-2.5 w-56 space-y-1.5 backdrop-blur-sm">
          <div className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold mb-1">
            Public Maritime Data
          </div>

          {(Object.keys(LAYER_META) as MaritimeLayerKey[]).map((key) => {
            const meta = LAYER_META[key];
            const isOn = layers[key];
            return (
              <label
                key={key}
                className="flex items-start gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => {
                    console.log(LOG, "toggle", { key, newValue: !isOn });
                    onToggle(key);
                  }}
                  className="mt-0.5 accent-cyan-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-gray-200 group-hover:text-cyan-300 transition-colors">
                    {LAYER_ICONS[key]}
                    <span className="font-medium">{meta.label}</span>
                    {key === "aisTraffic" && isOn && (
                      <span className="text-[10px] text-gray-500 font-mono">
                        ({aisCount})
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight mt-0.5">
                    {meta.source}
                  </div>
                </div>
              </label>
            );
          })}

          {/* Inline weather summary when enabled */}
          {layers.weather && (
            <div className="mt-2 pt-2 border-t border-gray-700">
              {weatherLoading ? (
                <div className="text-[10px] text-gray-500 animate-pulse">
                  Fetching marine weather…
                </div>
              ) : weatherData ? (
                <div className="space-y-0.5 text-[11px] font-mono">
                  <div className="text-gray-400 flex justify-between">
                    <span>Waves</span>
                    <span className="text-gray-200">
                      {weatherData.waveHeightM.toFixed(1)}m{" "}
                      {degreesToCardinal(weatherData.waveDirectionDeg)}
                    </span>
                  </div>
                  <div className="text-gray-400 flex justify-between">
                    <span>Wind</span>
                    <span className="text-gray-200">
                      {weatherData.windSpeedKts.toFixed(0)} kts{" "}
                      {degreesToCardinal(weatherData.windDirectionDeg)}
                    </span>
                  </div>
                  <div className="text-gray-400 flex justify-between">
                    <span>Period</span>
                    <span className="text-gray-200">
                      {weatherData.wavePeriodS.toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-gray-400 flex justify-between">
                    <span>Sea state</span>
                    <span className="text-gray-200">
                      {weatherData.seaState}
                    </span>
                  </div>
                  <div className="text-[9px] text-gray-600 mt-1">
                    Source: {weatherData.source === "open-meteo" ? "Open-Meteo API" : "Mock (offline)"}
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-gray-500">
                  No weather data available
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
