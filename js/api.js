// External API Layer (Open-Meteo Geocoding, Open-Meteo Weather, Frankfurter Currency)

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const CURRENCY_URL = 'https://api.frankfurter.dev/v1/latest';

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json();
}

export async function searchCities(query, { count = 8, signal } = {}) {
  const params = new URLSearchParams({
    name: query.trim(),
    count: String(count),
    language: 'en',
    format: 'json',
  });
  const data = await fetchJson(`${GEO_URL}?${params}`, { signal });
  if (!Array.isArray(data.results)) return [];

  return data.results.map((r) => ({
    id: String(r.id),
    name: r.name,
    country: r.country || 'Unknown',
    countryCode: r.country_code || '',
    region: r.admin1 || '',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || 'UTC',
    population: r.population || null,
  }));
}

export async function fetchWeather(latitude, longitude, timezone = 'auto', { signal } = {}) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone,
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    forecast_days: '7',
  });

  const data = await fetchJson(`${WEATHER_URL}?${params}`, { signal });
  if (!data.current || !data.daily) {
    throw new Error('Incomplete weather data received.');
  }

  return {
    timezone: data.timezone || timezone,
    current: {
      temperature: Math.round(data.current.temperature_2m),
      humidity: data.current.relative_humidity_2m,
      weatherCode: data.current.weather_code,
      windSpeed: data.current.wind_speed_10m,
      rainProbability: data.daily.precipitation_probability_max?.[0] ?? 0,
      sunrise: data.daily.sunrise?.[0] || null,
      sunset: data.daily.sunset?.[0] || null,
    },
    daily: data.daily.time.map((date, i) => ({
      date,
      weatherCode: data.daily.weather_code[i],
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      rainProbability: data.daily.precipitation_probability_max?.[i] ?? 0,
    })),
    fetchedAt: new Date().toISOString(),
  };
}

export async function convertCurrency(amount, from, to, { signal } = {}) {
  const params = new URLSearchParams({
    base: from,
    symbols: to,
  });
  const data = await fetchJson(`${CURRENCY_URL}?${params}`, { signal });
  const rate = data.rates?.[to];
  if (typeof rate !== 'number') {
    throw new Error(`Exchange rate unavailable for ${from} → ${to}.`);
  }

  return {
    amount: Number(amount),
    from,
    to,
    rate,
    converted: Number(amount) * rate,
    date: data.date || new Date().toISOString().split('T')[0],
    fetchedAt: new Date().toISOString(),
  };
}
