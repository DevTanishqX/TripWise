// Destination Search (Debounced + AbortController Cancellation)
import { searchCities } from '../api.js';
import { state, setLoading, setError } from '../state.js';
import { debounce, escapeHtml } from '../utils.js';
import { validateSearch } from '../validation.js';
import { renderLoadingState, renderEmptyState, renderErrorState } from '../ui/states.js';

// Each search box owns its request and results. Opening the header menu
// must not invalidate cards still displayed on the search page.
const searches = {
  page: { container: 'pageSearchResults', results: [] },
  dropdown: { container: 'headerSearchResults', results: [] },
  trip: { container: 'tripSearchResults', results: [] },
};

function updateSearchLoading() {
  setLoading('search', Object.values(searches).some((search) => search.controller));
}

export const debouncedDropdownSearch = debounce((query) => runCitySearch(query, 'dropdown'));
export const debouncedTripSearch = debounce((query) => runCitySearch(query, 'trip'));

export function clearSearchDropdown(target = 'dropdown') {
  const search = searches[target];
  if (target === 'trip') debouncedTripSearch.cancel();
  else debouncedDropdownSearch.cancel();
  search.controller?.abort();
  search.controller = null;
  search.results = [];
  const list = document.getElementById(search.container);
  list.classList.add('hidden');
  list.replaceChildren();
  updateSearchLoading();
}

export function retrySearch(button) {
  const target = button.dataset.target;
  runCitySearch(searches[target].query, target);
}

export async function runCitySearch(query, target = 'dropdown') {
  const search = searches[target];
  const container = document.getElementById(search.container);
  const pageError = document.getElementById('pageSearchError');
  search.controller?.abort();
  search.controller = null;
  search.results = [];
  search.query = query;
  const error = validateSearch(query);
  if (error) {
    if (target === 'page') {
      pageError.textContent = error;
      pageError.classList.remove('hidden');
      container.replaceChildren();
      updateSearchLoading();
    } else {
      clearSearchDropdown(target);
    }
    return;
  }

  if (target === 'page') pageError.classList.add('hidden');
  const controller = new AbortController();
  search.controller = controller;
  container.classList.remove('hidden');
  updateSearchLoading();
  setError('search', null);
  renderLoadingState(container, 'Searching destinations...');

  try {
    const results = await searchCities(query, { count: 8, signal: controller.signal });
    if (controller.signal.aborted) return;
    search.results = results;
    if (!results.length) {
      renderEmptyState(container, 'No destinations found', `No matches for "${query.trim()}". Try another city name.`);
    } else if (target === 'page') {
      renderPageResults(container, results);
    } else {
      renderDropdownResults(container, results);
    }
  } catch (err) {
    if (controller.signal.aborted) return;
    setError('search', err.message);
    renderErrorState(container, 'Could not reach the destination service.', 'search');
    container.querySelector('[data-retry]').dataset.target = target;
  } finally {
    if (controller === search.controller) {
      search.controller = null;
      updateSearchLoading();
    }
  }
}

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
    searches.page.results.find((c) => c.id === id) ||
    searches.dropdown.results.find((c) => c.id === id) ||
    searches.trip.results.find((c) => c.id === id) ||
    state.favourites.find((c) => c.id === id) ||
    null
  );
}

export function renderFavourites() {
  if (searches.page.results.length) {
    renderPageResults(document.getElementById('pageSearchResults'), searches.page.results);
  }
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
