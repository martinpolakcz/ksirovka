import { useEffect, useState } from "react";
import { venueHours } from "./tv-shared";

type WeatherSnapshot = {
  temperature: number;
};

const WEATHER_TTL_MS = 15 * 60 * 1000;
const LATITUDE = 49.173;
const LONGITUDE = 16.599;

let weatherCache: { at: number; data: WeatherSnapshot } | null = null;

async function fetchWeather(): Promise<WeatherSnapshot | null> {
  if (weatherCache && Date.now() - weatherCache.at < WEATHER_TTL_MS) return weatherCache.data;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${LATITUDE}&longitude=${LONGITUDE}` +
      `&current=temperature_2m&timezone=Europe%2FPrague`;
    const response = await fetch(url);
    if (!response.ok) return weatherCache?.data ?? null;
    const payload = (await response.json()) as { current?: { temperature_2m?: unknown } };
    const temperature = payload.current?.temperature_2m;
    if (typeof temperature !== "number") return weatherCache?.data ?? null;
    const data = { temperature: Math.round(temperature) };
    weatherCache = { at: Date.now(), data };
    return data;
  } catch {
    return weatherCache?.data ?? null;
  }
}

export function VenueStatus({ now, clockClassName }: { now: Date; clockClassName: string }) {
  const [temperature, setTemperature] = useState<number | null>(weatherCache?.data.temperature ?? null);
  const hours = venueHours(now);

  useEffect(() => {
    let cancelled = false;
    void fetchWeather().then((snapshot) => {
      if (!cancelled && snapshot) setTemperature(snapshot.temperature);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex items-center gap-3">
      <p className="text-right text-sm leading-tight text-ink/55">
        {temperature != null ? <span className="block text-base font-semibold text-ink">{temperature}°</span> : null}
        <span className="block">do {hours.closeHour}:00</span>
      </p>
      <p className={clockClassName}>{now.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })}</p>
    </div>
  );
}
