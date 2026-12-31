// Side-by-Side Destination Comparison (Parallel Fetching)
import { searchCities, fetchWeather, convertCurrency } from '../api.js';
import { state } from '../state.js';
import { escapeHtml, formatLocalTime, getWeatherInfo, guessCurrencyByCountry } from '../utils.js';
import { validateSearch } from '../validation.js';
import { renderLoadingState, renderEmptyState, renderErrorState } from '../ui/states.js';

export async function runComparison(nameA, nameB) {
  const errEl = document.getElementById('compareError');
  const container = document.getElementById('compareResultsContainer');
  if (!container) return;

  const errA = validateSearch(nameA);
  const errB = validateSearch(nameB);
  if (errA || errB) {
    if (errEl) {
      errEl.textContent = errA || errB;
      errEl.classList.remove('hidden');
    }
    return;
  }
  if (errEl) errEl.classList.add('hidden');

  container.innerHTML = `
    <div class="card"><div class="card-body" id="compareSlotA"></div></div>
    <div class="card"><div class="card-body" id="compareSlotB"></div></div>
  `;

  const slotA = document.getElementById('compareSlotA');
  const slotB = document.getElementById('compareSlotB');
  renderLoadingState(slotA, `Loading ${nameA}...`, true);
  renderLoadingState(slotB, `Loading ${nameB}...`, true);

  const baseCurr = state.defaultCurrency || 'INR';

  const loadOne = async (query, slotEl, key) => {
    try {
      const results = await searchCities(query, { count: 1 });
      if (!results.length) {
        throw new Error(`No destination found for "${query}".`);
      }
      const city = results[0];
      const weather = await fetchWeather(city.latitude, city.longitude, city.timezone);
      const localCurr = guessCurrencyByCountry(city.countryCode);

      let rateLabel = `1 ${baseCurr} = 1.00 ${localCurr}`;
      if (!localCurr) {
        rateLabel = 'Local currency unavailable';
      } else if (localCurr !== baseCurr) {
        try {
          const conv = await convertCurrency(1, baseCurr, localCurr);
          rateLabel = `1 ${baseCurr} = ${conv.rate.toFixed(4)} ${localCurr}`;
        } catch {
          rateLabel = `${localCurr} (rate unavailable)`;
        }
      }

      const data = { city, weather, localCurr, rateLabel };
      if (!slotEl.isConnected) return;
      state.compare[key] = data;
      renderCompareCard(slotEl, data);
    } catch (err) {
      renderErrorState(slotEl, err.message || `Could not load ${query}.`, 'compare');
    }
  };

  await Promise.allSettled([
    loadOne(nameA, slotA, 'cityA'),
    loadOne(nameB, slotB, 'cityB'),
  ]);
}

export function renderCompareInitial() {
  const container = document.getElementById('compareResultsContainer');
  if (!container) return;
  if (state.compare.cityA || state.compare.cityB) return;

  renderEmptyState(
    container,
    'Ready to compare two cities',
    'Enter two destinations above (e.g., Paris vs London) and click Compare to view side-by-side weather, rain chance, timezone, and currency.'
  );
}

function renderCompareCard(container, { city, weather, localCurr, rateLabel }) {
  const info = getWeatherInfo(weather.current.weatherCode);
  const max7 = Math.max(...weather.daily.map((d) => d.tempMax));
  const min7 = Math.min(...weather.daily.map((d) => d.tempMin));

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;margin-bottom:1rem;">
      <div>
        <h3 style="font-size:1.35rem;">${escapeHtml(city.name)}</h3>
        <p class="text-muted">${escapeHtml([city.region, city.country].filter(Boolean).join(', '))}</p>
      </div>
      <div style="text-align:right;">
        <span style="font-size:1.8rem;">${info.icon}</span>
        <div class="weather-temp" style="font-size:1.9rem;">${weather.current.temperature}°C</div>
      </div>
    </div>

    <div class="category-row"><span>Condition</span><strong>${escapeHtml(info.label)}</strong></div>
    <div class="category-row"><span>Rain Probability</span><strong>${weather.current.rainProbability}%</strong></div>
    <div class="category-row"><span>Humidity</span><strong>${weather.current.humidity}%</strong></div>
    <div class="category-row"><span>Wind Speed</span><strong>${weather.current.windSpeed} km/h</strong></div>
    <div class="category-row"><span>7-Day Range</span><strong>${min7}°C – ${max7}°C</strong></div>
    <div class="category-row"><span>Timezone</span><strong>${escapeHtml(weather.timezone)}</strong></div>
    <div class="category-row"><span>Local Time</span><strong>${escapeHtml(formatLocalTime(weather.timezone))}</strong></div>
    <div class="category-row"><span>Coordinates</span><strong>${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}</strong></div>
    <div class="category-row"><span>Currency</span><strong>${escapeHtml(localCurr || 'Unknown')}</strong></div>
    <div class="category-row"><span>Exchange Rate</span><strong>${escapeHtml(rateLabel)}</strong></div>
  `;
}
