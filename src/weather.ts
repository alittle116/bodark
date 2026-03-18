export const DEFAULT_WEATHER_LAT = 38.7975;
export const DEFAULT_WEATHER_LON = -83.957285;

export const WEATHER_LAT_KEY = 'weekend_farm_lat';
export const WEATHER_LON_KEY = 'weekend_farm_lon';
export const WEATHER_CACHE_KEY = 'weekend_farm_weather_cache';
export const WEATHER_CACHE_TIME_KEY = 'weekend_farm_weather_cache_time';

const WEATHER_CACHE_MAX_AGE_MS = 3 * 60 * 60 * 1000;

type NumberArray = number[];

type DayLabel = 'Friday' | 'Saturday' | 'Sunday';

export type OpenMeteoWeather = {
  latitude?: number;
  longitude?: number;
  timezone: string;
  hourly: {
    time: string[];
    temperature_2m: NumberArray;
    precipitation_probability: NumberArray;
    precipitation: NumberArray;
    windspeed_10m: NumberArray;
    windgusts_10m: NumberArray;
  };
  daily: {
    time: string[];
    temperature_2m_max: NumberArray;
    temperature_2m_min: NumberArray;
    precipitation_sum: NumberArray;
    precipitation_probability_max: NumberArray;
  };
};

export type WeekendDaySummary = {
  label: DayLabel;
  dateKey: string;
  high: number | null;
  low: number | null;
  precipProbabilityMax: number | null;
  precipSum: number | null;
  peakWindGust: number | null;
};

export type WeekendSummary = {
  days: WeekendDaySummary[];
  suggestion: string;
  hasEnoughData: boolean;
};

export type WeatherLocation = {
  lat: number;
  lon: number;
};

export function normalizeWeatherLocation(latInput: number, lonInput: number): WeatherLocation {
  const latIsValid = Number.isFinite(latInput) && latInput >= -90 && latInput <= 90;
  const lonIsValid = Number.isFinite(lonInput) && lonInput >= -180 && lonInput <= 180;

  return {
    lat: latIsValid ? latInput : DEFAULT_WEATHER_LAT,
    lon: lonIsValid ? lonInput : DEFAULT_WEATHER_LON
  };
}

export function readWeatherLocation(): WeatherLocation {
  const rawLat = localStorage.getItem(WEATHER_LAT_KEY);
  const rawLon = localStorage.getItem(WEATHER_LON_KEY);

  const parsedLat = rawLat === null ? Number.NaN : Number.parseFloat(rawLat);
  const parsedLon = rawLon === null ? Number.NaN : Number.parseFloat(rawLon);

  return normalizeWeatherLocation(parsedLat, parsedLon);
}

export function writeWeatherLocation(lat: number, lon: number): WeatherLocation {
  const normalized = normalizeWeatherLocation(lat, lon);
  localStorage.setItem(WEATHER_LAT_KEY, String(normalized.lat));
  localStorage.setItem(WEATHER_LON_KEY, String(normalized.lon));
  return normalized;
}

export async function fetchWeather(lat: number, lon: number): Promise<OpenMeteoWeather> {
  const location = normalizeWeatherLocation(lat, lon);
  const params = new URLSearchParams({
    latitude: String(location.lat),
    longitude: String(location.lon),
    hourly:
      'temperature_2m,precipitation_probability,precipitation,windspeed_10m,windgusts_10m',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
    forecast_days: '14',
    timezone: 'auto',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph'
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Weather request failed with status ${response.status}`);
  }

  const data = (await response.json()) as OpenMeteoWeather;
  if (!data?.hourly?.time || !data?.daily?.time) {
    throw new Error('Unexpected weather response');
  }

  return data;
}

export function writeCachedWeather(weather: OpenMeteoWeather, cacheTime = Date.now()): void {
  localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(weather));
  localStorage.setItem(WEATHER_CACHE_TIME_KEY, String(cacheTime));
}

export function readCachedWeather(maxAgeMs = WEATHER_CACHE_MAX_AGE_MS): {
  weather: OpenMeteoWeather;
  cacheTime: number;
} | null {
  try {
    const rawWeather = localStorage.getItem(WEATHER_CACHE_KEY);
    const rawTime = localStorage.getItem(WEATHER_CACHE_TIME_KEY);
    if (!rawWeather || !rawTime) return null;

    const cacheTime = Number.parseInt(rawTime, 10);
    if (!Number.isFinite(cacheTime)) return null;

    const ageMs = Date.now() - cacheTime;
    if (ageMs > maxAgeMs) return null;

    const weather = JSON.parse(rawWeather) as OpenMeteoWeather;
    if (!weather?.hourly?.time || !weather?.daily?.time) return null;

    return { weather, cacheTime };
  } catch {
    return null;
  }
}

export function isWeatherForLocation(
  weather: OpenMeteoWeather,
  lat: number,
  lon: number,
  tolerance = 0.2
): boolean {
  const weatherLat = weather.latitude;
  const weatherLon = weather.longitude;
  if (!Number.isFinite(weatherLat) || !Number.isFinite(weatherLon)) {
    return false;
  }

  return (
    Math.abs((weatherLat as number) - lat) <= tolerance &&
    Math.abs((weatherLon as number) - lon) <= tolerance
  );
}

function startOfDay(dateInput: Date): Date {
  return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getUpcomingSaturday(now: Date): Date {
  const today = startOfDay(now);
  const saturdayDay = 6;
  const deltaDays = (saturdayDay - today.getDay() + 7) % 7 || 7;
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + deltaDays);
}

function getDailyValue(values: NumberArray, index: number): number | null {
  const value = values[index];
  return Number.isFinite(value) ? value : null;
}

function getPeakWindGust(weather: OpenMeteoWeather, dateKey: string): number | null {
  const { time, windgusts_10m } = weather.hourly;
  let peak: number | null = null;

  for (let i = 0; i < time.length; i += 1) {
    if (!time[i].startsWith(dateKey)) continue;
    const gust = windgusts_10m[i];
    if (!Number.isFinite(gust)) continue;
    if (peak === null || gust > peak) {
      peak = gust;
    }
  }

  return peak;
}

function getPlanSuggestion(days: WeekendDaySummary[]): string {
  const maxPrecipProbability = days.reduce(
    (max, day) => Math.max(max, day.precipProbabilityMax ?? 0),
    0
  );
  const maxPrecipSum = days.reduce((max, day) => Math.max(max, day.precipSum ?? 0), 0);
  const maxWindGust = days.reduce((max, day) => Math.max(max, day.peakWindGust ?? 0), 0);

  if (maxPrecipProbability >= 60 || maxPrecipSum >= 5) {
    return 'Rain likely: prioritize indoor / planning / tool tasks';
  }

  if (maxWindGust >= 25) {
    return 'Windy: avoid tarps/row cover; do transplanting/mulching';
  }

  return 'Good outdoor window: plant, mulch, set drip, trellis work';
}

export function getWeekendSummary(weather: OpenMeteoWeather, now = new Date()): WeekendSummary {
  const saturday = getUpcomingSaturday(now);
  const friday = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() - 1);
  const sunday = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + 1);

  const targets: Array<{ label: DayLabel; date: Date }> = [
    { label: 'Friday', date: friday },
    { label: 'Saturday', date: saturday },
    { label: 'Sunday', date: sunday }
  ];

  const dailyIndexByDate = new Map<string, number>();
  weather.daily.time.forEach((dateKey, index) => {
    dailyIndexByDate.set(dateKey, index);
  });

  const days: WeekendDaySummary[] = targets.map(({ label, date }) => {
    const dateKey = toDateKey(date);
    const dailyIndex = dailyIndexByDate.get(dateKey);

    if (dailyIndex === undefined) {
      return {
        label,
        dateKey,
        high: null,
        low: null,
        precipProbabilityMax: null,
        precipSum: null,
        peakWindGust: getPeakWindGust(weather, dateKey)
      };
    }

    return {
      label,
      dateKey,
      high: getDailyValue(weather.daily.temperature_2m_max, dailyIndex),
      low: getDailyValue(weather.daily.temperature_2m_min, dailyIndex),
      precipProbabilityMax: getDailyValue(weather.daily.precipitation_probability_max, dailyIndex),
      precipSum: getDailyValue(weather.daily.precipitation_sum, dailyIndex),
      peakWindGust: getPeakWindGust(weather, dateKey)
    };
  });

  const hasEnoughData = days.every((day) => day.high !== null && day.low !== null);

  return {
    days,
    suggestion: hasEnoughData
      ? getPlanSuggestion(days)
      : 'Weather data is still loading for part of this weekend. Try Refresh soon.',
    hasEnoughData
  };
}
