// ============================================================================
// MARINE WEATHER SERVICE
// Fetches marine weather from Open-Meteo's free Marine API + Weather API.
// Falls back to mock data if the API is unreachable (offline demo, CORS, etc).
//
// APIs used (no API key required):
//   - Marine: https://open-meteo.com/en/docs/marine-weather-api
//   - Weather: https://open-meteo.com/en/docs
//
// This is a publicly available maritime data source per Hackathon Track #1.
// ============================================================================

import type { MarineWeatherData, SeaStateLabel } from "../../types";

const LOG = "[FleetCommand:Weather]";

/** Convert m/s to knots */
function msToKts(ms: number): number {
  return ms * 1.94384;
}

/** Derive WMO sea state label from significant wave height */
function seaStateFromWaveHeight(heightM: number): SeaStateLabel {
  if (heightM < 0.1) return "Calm";
  if (heightM < 0.5) return "Smooth";
  if (heightM < 1.25) return "Slight";
  if (heightM < 2.5) return "Moderate";
  if (heightM < 4.0) return "Rough";
  if (heightM < 6.0) return "Very Rough";
  return "High";
}

/** Convert degrees to cardinal direction string */
export function degreesToCardinal(deg: number): string {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}

// ─── Open-Meteo API fetcher ──────────────────────────────────────────────────

interface OpenMeteoMarineResponse {
  current?: {
    wave_height?: number;
    wave_direction?: number;
    wave_period?: number;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}

async function fetchFromOpenMeteo(
  lat: number,
  lon: number
): Promise<MarineWeatherData> {
  console.log(LOG, "fetching from Open-Meteo", { lat, lon });

  const [marineRes, weatherRes] = await Promise.all([
    fetch(
      `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=wave_height,wave_direction,wave_period`
    ),
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=wind_speed_10m,wind_direction_10m`
    ),
  ]);

  if (!marineRes.ok || !weatherRes.ok) {
    throw new Error(
      `Open-Meteo HTTP error: marine=${marineRes.status} weather=${weatherRes.status}`
    );
  }

  const marine: OpenMeteoMarineResponse = await marineRes.json();
  const weather: OpenMeteoWeatherResponse = await weatherRes.json();

  const waveHeightM = marine.current?.wave_height ?? 0;
  const waveDirectionDeg = marine.current?.wave_direction ?? 0;
  const wavePeriodS = marine.current?.wave_period ?? 0;
  const windSpeedKts = msToKts(weather.current?.wind_speed_10m ?? 0);
  const windDirectionDeg = weather.current?.wind_direction_10m ?? 0;

  const result: MarineWeatherData = {
    waveHeightM,
    waveDirectionDeg,
    wavePeriodS,
    windSpeedKts,
    windDirectionDeg,
    seaState: seaStateFromWaveHeight(waveHeightM),
    fetchedAt: new Date(),
    source: "open-meteo",
  };

  console.log(LOG, "Open-Meteo data fetched", {
    waveHeightM: result.waveHeightM,
    windSpeedKts: result.windSpeedKts.toFixed(1),
    seaState: result.seaState,
    source: result.source,
  });

  return result;
}

// ─── Mock fallback ───────────────────────────────────────────────────────────

function getMockWeather(): MarineWeatherData {
  console.log(LOG, "using mock weather data (API unavailable or offline)");
  return {
    waveHeightM: 1.2,
    waveDirectionDeg: 315,
    wavePeriodS: 6.5,
    windSpeedKts: 14.8,
    windDirectionDeg: 22,
    seaState: "Slight",
    fetchedAt: new Date(),
    source: "mock",
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Fetch marine weather for a given position.
 * Tries the real Open-Meteo API first; falls back to mock data on failure.
 */
export async function fetchMarineWeather(
  lat: number,
  lon: number
): Promise<MarineWeatherData> {
  console.log(LOG, "fetchMarineWeather called", { lat, lon });
  try {
    return await fetchFromOpenMeteo(lat, lon);
  } catch (err) {
    console.error(LOG, "Open-Meteo fetch failed, falling back to mock", {
      error: err instanceof Error ? err.message : String(err),
    });
    return getMockWeather();
  }
}
