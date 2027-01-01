import { state } from './state.js';
import { validCity, validDate } from './validation.js';
import { cityKey, currencies, addDays } from './utils.js';

// A weather response can arrive while a search or a conversion is still pending.
export const requestEvents = new EventTarget();
function changePending(count) {
  state.pendingRequests += count;
  requestEvents.dispatchEvent(new Event('change'));
}

// Open-Meteo and Frankfurter are read-only. Only our application saves trip changes.
async function getJSON(url, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  else signal?.addEventListener('abort', cancel);
  changePending(1);
  const timer = setTimeout(cancel, 9000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
    changePending(-1);
  }
}

async function searchCities(query, signal) {
  const params = new URLSearchParams({ name: query, count: 10, language: 'en', format: 'json' });
  const data = await getJSON('https://geocoding-api.open-meteo.com/v1/search?' + params, signal);
  const places = (data.results || [])
    .map((c) => ({
      name: c.name,
      country: c.country || c.country_code || 'Unknown',
      code: c.country_code || '',
      region: c.admin1 || '',
      lat: c.latitude,
      lon: c.longitude,
      zone: c.timezone || 'UTC',
      population: c.population,
    }))
    .filter(validCity);
  return places.filter((c, i) => places.findIndex((p) => cityKey(c) === cityKey(p)) === i);
}

async function getWeather(city, signal) {
  const params = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    timezone: 'auto',
    forecast_days: 7,
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
  });
  const data = await getJSON('https://api.open-meteo.com/v1/forecast?' + params, signal);
  const now = data.current;
  const daily = data.daily;
  if (!Number.isFinite(now?.temperature_2m) || daily?.time?.length !== 7)
    throw new Error('Incomplete forecast');
  const days = daily.time.map((date, i) => ({
    date,
    code: daily.weather_code[i],
    high: daily.temperature_2m_max[i],
    low: daily.temperature_2m_min[i],
    rain: daily.precipitation_probability_max[i],
    rise: daily.sunrise[i]?.slice(11),
    set: daily.sunset[i]?.slice(11),
  }));
  if (!days.every((day) => validDate(day.date) && Number.isFinite(day.high) && Number.isFinite(day.low)))
    throw new Error('Incomplete forecast');
  return {
    temp: now.temperature_2m,
    humidity: now.relative_humidity_2m,
    wind: now.wind_speed_10m,
    code: now.weather_code,
    night: !now.is_day,
    days,
    updated: now.time?.slice(11),
  };
}

async function getRate(from, to, signal) {
  if (!currencies.includes(from) || !currencies.includes(to) || from === to)
    throw new Error('Select two different currencies.');
  const data = await getJSON(`https://api.frankfurter.dev/v2/rate/${from}/${to}`, signal);
  if (!(data.rate > 0) || !Number.isFinite(data.rate) || !validDate(data.date))
    throw new Error('Rate unavailable');
  return { from, to, rate: data.rate, date: data.date };
}

// A labelled fallback only for the sample itinerary. Never show examples for real trips.
function sampleForecast() {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const days = [
    [2, 15, 7, 10],
    [0, 17, 8, 0],
    [1, 16, 8, 10],
    [61, 13, 6, 70],
    [3, 14, 7, 25],
    [2, 15, 6, 10],
    [0, 17, 9, 0],
  ].map(([code, high, low, rain], i) => ({
    date: addDays(today, i),
    code,
    high,
    low,
    rain,
    rise: '06:51',
    set: '17:13',
  }));
  return { temp: 14, code: 2, humidity: 62, wind: 12, days, sample: true };
}

function condition(code, night = false) {
  if (code === 0) return [night ? 'Clear night' : 'Sunny', night ? 'moon' : 'sun'];
  if (code === 1 || code === 2) return ['Partly cloudy', night ? 'cloudMoon' : 'partly'];
  if (code === 3) return ['Overcast', 'cloud'];
  if ([45, 48].includes(code)) return ['Foggy', 'fog'];
  if (code >= 51 && code <= 57) return ['Drizzle', 'rain'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['Snow', 'snow'];
  if (code >= 95) return ['Thunderstorms', 'storm'];
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return ['Rain showers', 'rain'];
  return ['Unavailable', 'cloud'];
}

function suggestion(day) {
  const type = condition(day.code)[1];
  if (type === 'storm')
    return 'Thunderstorms are possible. Keep indoor options handy and check local alerts.';
  if (type === 'snow') return 'Snow is forecast. Leave extra time between stops.';
  if (day.rain >= 50 || type === 'rain') return 'Pack an umbrella and keep a museum or café as a backup.';
  if (day.high >= 30) return 'Plan outdoor walks early and save the afternoon for indoor stops.';
  if (day.low <= 5) return 'Take a warm layer for morning and evening walks.';
  return 'A good day for a walking route or an outdoor market.';
}

export { condition, suggestion, getWeather, getRate, searchCities, sampleForecast };
