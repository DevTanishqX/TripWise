// Destination Search (Debounced + AbortController Cancellation)
import { searchCities } from '../api.js';
import { state, setLoading, setError } from '../state.js';
import { debounce, escapeHtml } from '../utils.js';
import { validateSearch } from '../validation.js';
import { renderLoadingState, renderEmptyState, renderErrorState, showToast } from '../ui/states.js';

let activeController = null;
let lastResults = [];

export function getLastSearchResults() {
  return lastResults;
}

export function clearSearchDropdown() {
  const dropdown = document.getElementById('headerSearchResults');
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
  }
}

export async function runCitySearch(query, target = 'dropdown') {
  const errMsg = validateSearch(query);
  const pageError = document.getElementById('pageSearchError');
  const container = document.getElementById(
    target === 'page' ? 'pageSearchResults' : 'headerSearchResults'
  );
  if (!container) return;

  if (errMsg) {
    if (target === 'page' && pageError) {
      pageError.textContent = errMsg;
      pageError.classList.remove('hidden');
    } else {
      clearSearchDropdown();
    }
    return;
  }

  if (pageError) pageError.classList.add('hidden');

  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();

  if (target === 'dropdown') {
    container.classList.remove('hidden');
  }
  setLoading('search', true);
  setError('search', null);
  renderLoadingState(container, 'Searching destinations...');

  try {
    const results = await searchCities(query, { count: 8, signal: activeController.signal });
    lastResults = results;

    if (!results.length) {
      renderEmptyState(container, 'No destinations found', `No matches for "${query.trim()}". Try another city name.`);
      return;
    }

    if (target === 'dropdown') {
      renderDropdownResults(container, results);
    } else {
      renderPageResults(container, results);
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
    setError('search', err.message);
    renderErrorState(container, 'No response received from the destination service.', 'search');
    showToast('Could not search destinations. Please retry.', 'error');
  } finally {
    setLoading('search', false);
  }
}

export const debouncedDropdownSearch = debounce((query) => {
  if ((query || '').trim().length < 2) {
    clearSearchDropdown();
    return;
  }
  runCitySearch(query, 'dropdown');
}, 350);

function renderDropdownResults(container, results) {
  container.innerHTML = results
    .map(
      (city) => `
      <button type="button" class="search-dropdown-item" data-select-city="${escapeHtml(city.id)}" role="option">
        <div>
          <strong>${escapeHtml(city.name)}</strong>
          <div class="text-muted">${escapeHtml([city.region, city.country].filter(Boolean).join(', '))}</div>
        </div>
        <span class="badge">${escapeHtml(city.countryCode || 'CITY')}</span>
      </button>
    `
    )
    .join('');
}

function renderPageResults(container, results) {
  container.innerHTML = results
    .map(
      (city) => `
      <article class="result-card">
        <div>
          <h3>${escapeHtml(city.name)}</h3>
          <p class="text-muted">${escapeHtml([city.region, city.country].filter(Boolean).join(', '))}</p>
        </div>
        <div class="text-muted">
          <div>Lat: ${city.latitude.toFixed(2)}, Lon: ${city.longitude.toFixed(2)}</div>
          <div>Timezone: ${escapeHtml(city.timezone)}</div>
          ${city.population ? `<div>Population: ${city.population.toLocaleString()}</div>` : ''}
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-select-city="${escapeHtml(city.id)}">Select Destination</button>
          <button type="button" class="btn btn-secondary btn-sm" data-toggle-fav-id="${escapeHtml(city.id)}">
            ${isFavourite(city.id) ? '★ Saved' : '☆ Favourite'}
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

export function isFavourite(cityId) {
  return state.favourites.some((f) => f.id === String(cityId));
}

export function findCityById(cityId) {
  const id = String(cityId);
  return (
    lastResults.find((c) => c.id === id) ||
    state.favourites.find((c) => c.id === id) ||
    null
  );
}

export function renderFavourites() {
  const container = document.getElementById('favouritesContainer');
  if (!container) return;

  if (!state.favourites.length) {
    renderEmptyState(container, 'No favourite destinations yet', 'Search for a city and mark it as a favourite for quick access.');
    return;
  }

  container.innerHTML = `
    <div class="search-results-grid">
      ${state.favourites
        .map(
          (city) => `
        <article class="result-card">
          <div>
            <h3>${escapeHtml(city.name)}</h3>
            <p class="text-muted">${escapeHtml([city.region, city.country].filter(Boolean).join(', '))}</p>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-select-city="${escapeHtml(city.id)}">Open</button>
            <button type="button" class="btn btn-ghost btn-sm" data-remove-fav="${escapeHtml(city.id)}">Remove</button>
          </div>
        </article>
      `
        )
        .join('')}
    </div>
  `;
}
