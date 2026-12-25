// Free Live Weather Auto-Match via Open-Meteo ($0, zero API key required)

const CACHE_KEY = 'jagiyas_closet_weather_cache';
const CACHE_TTL_MS = 30 * 60 * 1000;

const WMO_LABELS = {
  0: 'Clear',
  1: 'Mostly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Misty',
  51: 'Light Drizzle',
  53: 'Drizzle',
  55: 'Heavy Drizzle',
  61: 'Light Rain',
  63: 'Rain',
  65: 'Heavy Rain',
  66: 'Freezing Rain',
  67: 'Freezing Rain',
  71: 'Light Snow',
  73: 'Snow',
  75: 'Heavy Snow',
  80: 'Rain Showers',
  81: 'Showers',
  82: 'Heavy Showers',
  95: 'Thunderstorm',
  96: 'Storm',
  99: 'Storm'
};

function mapWeatherKey(code, tempC, windKmh) {
  const isRainy = (code >= 51 && code <= 67) || (code >= 80 && code <= 99);
  if (isRainy) return 'rainy';
  if (tempC >= 26) return 'warm';
  if (tempC <= 16) return 'cool';
  if (windKmh >= 18) return 'breezy';
  return 'breezy';
}

export function getCachedWeather() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (!raw || !raw.fetchedAt) return null;
    if (Date.now() - raw.fetchedAt > CACHE_TTL_MS) return null;
    return raw;
  } catch {
    return null;
  }
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not available on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, () => {
      reject(new Error('Allow location access to match today\'s weather.'));
    }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 });
  });
}

export async function fetchLiveWeather() {
  const pos = await getPosition();
  const lat = pos.coords.latitude.toFixed(3);
  const lon = pos.coords.longitude.toFixed(3);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not reach weather service right now.');
  const data = await res.json();
  const cur = data?.current;
  if (!cur) throw new Error('Weather data was unavailable.');

  const tempC = Math.round(cur.temperature_2m);
  const code = Number(cur.weather_code || 0);
  const windKmh = Number(cur.wind_speed_10m || 0);
  const result = {
    tempC,
    code,
    label: WMO_LABELS[code] || (tempC >= 26 ? 'Sunny' : tempC <= 16 ? 'Cool' : 'Mild'),
    weatherKey: mapWeatherKey(code, tempC, windKmh),
    fetchedAt: Date.now()
  };

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {}
  return result;
}
