// Weather Dashboard & 7-Day Forecast
import { fetchWeather } from '../api.js';
import { state, setLoading, setError, notify } from '../state.js';
import { escapeHtml, formatDayName, formatLocalTime, formatSunTime, getWeatherInfo } from '../utils.js';
import { renderLoadingState, renderEmptyState, renderErrorState, showToast } from '../ui/states.js';

let weatherRequest;

export async function loadWeatherForDestination(dest) {
  weatherRequest?.abort();
  state.weather = null;
  setError('weather', null);
  if (!dest) {
    setLoading('weather', false);
    renderWeatherSection();
    return;
  }

  weatherRequest = new AbortController();
  const { signal } = weatherRequest;
  const weatherContainer = document.getElementById('weatherContainer');
  const forecastContainer = document.getElementById('forecastContainer');

  setLoading('weather', true);
  renderLoadingState(weatherContainer, 'Loading weather information...', true);
  renderLoadingState(forecastContainer, 'Loading 7-day forecast...', true);

  try {
    const data = await fetchWeather(dest.latitude, dest.longitude, dest.timezone || 'auto', { signal });
    if (signal.aborted) return;
    state.weather = data;
    notify('weather');
  } catch (err) {
    if (signal.aborted) return;
    state.weather = null;
    setError('weather', err.message);
    renderErrorState(weatherContainer, 'Weather information could not be loaded.', 'weather');
    renderErrorState(forecastContainer, 'Forecast could not be loaded.', 'weather');
    showToast('Failed to load weather data.', 'error');
  } finally {
    if (!signal.aborted) setLoading('weather', false);
  }
}

export function renderWeatherSection() {
  const weatherContainer = document.getElementById('weatherContainer');
  const forecastContainer = document.getElementById('forecastContainer');
  const dest = state.selectedDestination;

  if (!dest) {
    renderEmptyState(
      weatherContainer,
      'No destination selected',
      'Use the search bar above to find a city and view live weather, timezone, and local time.'
    );
    renderEmptyState(
      forecastContainer,
      'Forecast will appear here',
      'Select a destination to load its seven-day weather forecast.'
    );
    return;
  }

  if (state.errors.weather) {
    renderErrorState(weatherContainer, 'Weather information could not be loaded.', 'weather');
    renderErrorState(forecastContainer, 'Forecast could not be loaded.', 'weather');
    return;
  }

  if (!state.weather) return;

  const { current, daily, timezone } = state.weather;
  const info = getWeatherInfo(current.weatherCode);

  weatherContainer.innerHTML = `
    <div class="weather-hero ${info.cls}">
      <div>
        <div class="text-muted">${escapeHtml([dest.region, dest.country].filter(Boolean).join(', '))}</div>
        <h3 style="font-size:1.5rem;margin-top:2px;">${escapeHtml(dest.name)}</h3>
        <div class="text-muted" style="margin-top:4px;">
          Local time: <strong>${escapeHtml(formatLocalTime(timezone))}</strong> (${escapeHtml(timezone)})
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem;">
        <span style="font-size:2.5rem;" aria-hidden="true">${info.icon}</span>
        <div>
          <div class="weather-temp">${current.temperature}°C</div>
          <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(info.label)}</div>
        </div>
      </div>
    </div>

    <div class="weather-meta-grid">
      <div class="stat-tile">
        <div class="stat-label">Humidity</div>
        <div class="stat-value">${current.humidity}%</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Wind Speed</div>
        <div class="stat-value">${current.windSpeed} km/h</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Rain Probability</div>
        <div class="stat-value">${current.rainProbability}%</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Sunrise / Sunset</div>
        <div class="stat-value">${escapeHtml(formatSunTime(current.sunrise))} / ${escapeHtml(formatSunTime(current.sunset))}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Coordinates</div>
        <div class="stat-value">${dest.latitude.toFixed(2)}, ${dest.longitude.toFixed(2)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Population</div>
        <div class="stat-value">${dest.population ? dest.population.toLocaleString() : 'N/A'}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Country</div>
        <div class="stat-value">${escapeHtml(dest.country)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Timezone</div>
        <div class="stat-value" style="font-size:0.86rem;">${escapeHtml(timezone)}</div>
      </div>
    </div>
  `;

  forecastContainer.innerHTML = `
    <div class="forecast-grid">
      ${daily
        .map((day, idx) => {
          const dayInfo = getWeatherInfo(day.weatherCode);
          const label = idx === 0 ? 'Today' : formatDayName(day.date);
          return `
            <article class="forecast-card ${dayInfo.cls}">
              <div class="forecast-day">${escapeHtml(label)}</div>
              <div class="forecast-icon" aria-hidden="true">${dayInfo.icon}</div>
              <div class="forecast-temps">${day.tempMax}° <span class="min">/ ${day.tempMin}°</span></div>
              <div class="forecast-cond">${escapeHtml(dayInfo.label)}</div>
              <div class="badge" style="margin-top:auto;">💧 ${day.rainProbability}%</div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}
