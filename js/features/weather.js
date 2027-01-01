import { condition, suggestion, getWeather, sampleForecast } from '../api.js';
import { state, place, activeTrip } from '../state.js';
import { esc, shortDate, temperature, icon, $, failed, loading, hour } from '../ui/states.js';
import { cityKey, cities } from '../utils.js';

function sky(code, night = false) {
  const [label, type] = condition(code, night);
  const sun = `<g stroke="#ffb527" stroke-linecap="round" stroke-width="3.4">
    ${Array.from({ length: 8 }, (_, i) => `<path d="M32 5v5" transform="rotate(${i * 45} 32 32)"/>`).join('')}
    </g><circle cx="32" cy="32" r="17" fill="#ffbd2e"/><circle cx="29" cy="27" r="11" fill="#ffcd45"/>`;
  const moon = '<path d="M45 42A23 23 0 0 1 23 9a23 23 0 1 0 22 33" fill="#8996d6"/>';
  const cloud = `<path fill="#b4c7de" d="M15 50C-1 48 3 26 17 27C22 9 47 9 50 29C65 30 64 51 51 51H15Z"/>
    <path fill="#d6e4f3" d="M15 47C0 45 5 26 18 27C23 10 46 11 49 30C62 30 62 47 50 47Z"/>`;
  let drawing = cloud;
  if (type === 'sun') drawing = sun;
  if (type === 'moon') drawing = moon;
  if (type === 'partly' || type === 'cloudMoon')
    drawing = `<g transform="translate(-1 -2) scale(.85)">${night ? moon : sun}</g><g transform="translate(10 13) scale(.88)">${cloud}</g>`;
  if (['rain', 'storm', 'snow', 'fog'].includes(type)) {
    const drops = {
      rain: 'M20 47l-4 9M34 47l-4 10M48 47l-4 9',
      fog: 'M14 49h36M21 57h21',
      snow: 'M18 52h.2M32 58h.2M46 52h.2',
      storm: 'M35 42l-8 9h9l-7 10',
    };
    drawing = `<g transform="translate(0 -8)">${cloud}</g><path d="${drops[type]}" fill="none" stroke="${type === 'storm' ? '#f6b635' : '#579fe6'}" stroke-linecap="round" stroke-width="5"/>`;
  }
  return `<svg class="sky" viewBox="0 0 64 64" aria-label="${label}" role="img"><title>${label}</title>${drawing}</svg>`;
}

function forecast(w, compact = false) {
  return `<div class="forecast ${compact ? 'compact' : ''}">${w.days
    .map(
      (day, i) => `
    <button data-action="forecast" data-index="${i}" class="forecast-day ${!compact && i === state.forecast ? 'selected' : ''}"
      title="${esc(condition(day.code)[0])} · ${day.rain ?? '—'}% rain" ${compact ? 'disabled' : ''}>
      <span>${i ? shortDate(day.date, { weekday: 'short' }) : 'Today'}</span>
      ${sky(day.code)}
      <span class="high-low"><strong>${temperature(day.high)}</strong> ${temperature(day.low)}</span>
      <span class="rain-chance">${icon('Droplets', 13)} ${day.rain ?? '—'}%</span>
    </button>`
    )
    .join('')}</div>`;
}
function locationSummary(city) {
  const facts = [
    ['Time zone', city.zone],
    ['Coordinates', city.lat.toFixed(2) + '°, ' + city.lon.toFixed(2) + '°'],
    ['Population', city.population ? Number(city.population).toLocaleString() : 'Unavailable'],
  ];
  return `<div class="location-summary">${facts
    .map(([label, value]) => `<div>${label}<strong>${esc(value)}</strong></div>`)
    .join('')}</div>`;
}

function renderWeather() {
  if (!$('#weather')) return;
  const w = state.weather;
  const unit = state.db.unit;
  let content = state.weatherError
    ? failed('Weather unavailable. Check your connection.', 'reload-weather')
    : loading('Checking the forecast…');
  if (w) {
    const day = w.days[state.forecast];
    const future = state.forecast > 0;
    const code = future ? day.code : w.code,
      night = !future && w.night;
    const [label, type] = condition(code, night);
    content = `<div class="now ${type}">
      <div class="temperature">${sky(code, night)}
        <div><strong>${temperature(future ? day.high : w.temp)}${unit}</strong><span>${label}${future ? ' · High' : ''}</span></div>
      </div>
      <div class="weather-info">
        ${
          future
            ? `<span>Low ${temperature(day.low)}${unit}</span><span>${shortDate(day.date)}</span>`
            : `<span>${icon('Droplets', 17)} ${w.humidity ?? '—'}% humidity</span><span>${icon('Wind', 17)} ${w.wind ?? '—'} km/h</span>`
        }
        <span>${icon('CloudRain', 17)} ${day.rain ?? '—'}% rain</span>
      </div>
    </div>
    ${locationSummary(place())}
    ${forecast(w)}
    <div class="weather-tip">${icon('Compass', 17)}<span>${suggestion(day)}</span></div>
    <div class="weather-tail">
      ${
        w.sample
          ? `<button class="text-btn" data-action="reload-weather" title="Live weather unavailable">Sample forecast · Retry</button>`
          : `<span>${icon('Sunrise', 16)} ${hour(day.rise)} &nbsp; ${icon('Sunset', 16)} ${hour(day.set)}</span>`
      }
      <button data-action="weather-details" class="text-btn">Details</button>
    </div>`;
  }
  $('#weather').innerHTML =
    `<div class="card-title"><h2>Weather <span class="weather-place">· ${esc(place()?.name)}</span></h2>
    <div class="unit-switch">${['C', 'F'].map((u) => `<button class="${u === unit ? 'on' : ''}" data-action="unit" data-unit="${u}">°${u}</button>`).join('')}</div></div>${content}`;
}

async function refreshWeather() {
  const city = place();
  if (!city) return;
  state.weatherJob?.abort();
  const job = new AbortController();
  state.weatherJob = job;
  state.weather = null;
  state.weatherError = false;
  $('#refresh').classList.add('spin');
  renderWeather();
  try {
    const w = await getWeather(city, job.signal);
    if (!job.signal.aborted) state.weather = w;
  } catch {
    if (job.signal.aborted) return;
    state.weatherError = true;
    if (activeTrip()?.sample && cityKey(city) === cityKey(cities[0])) state.weather = sampleForecast();
  } finally {
    if (job === state.weatherJob) {
      $('#refresh').classList.remove('spin');
      renderWeather();
    }
  }
}

export { renderWeather, refreshWeather, sky, forecast };
