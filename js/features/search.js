import { state } from '../state.js';
import { $, cover, esc, failed, loading } from '../ui/states.js';
import { cities, localMatches } from '../utils.js';
import { searchCities } from '../api.js';

// Each input has its own timer and controller, including the two comparison searches.
function hideSearches(except = '') {
  document.querySelectorAll('[data-search]').forEach((input) => {
    const id = input.id;
    if (id === except) return;
    const search = state.searches[id];
    clearTimeout(search?.timer);
    search?.job?.abort();
    $('#' + id + '-list').hidden = true;
    input.setAttribute('aria-expanded', 'false');
  });
}
function results(id, places, caption = '', problem = '') {
  const search = state.searches[id];
  search.places = places;
  const list = $('#' + id + '-list');
  if (!list) return;
  const content = places
    .map(
      (c, i) => `<button type="button" data-action="choose" data-source="${id}" data-index="${i}"
      data-city="${esc(c.name)}" data-country="${esc(c.country)}" data-lat="${esc(c.lat)}" data-lon="${esc(c.lon)}">
    <span class="thumb">${cover(c)}</span>
    <span><strong>${esc(c.name)}</strong><small>${esc([c.region, c.country].filter(Boolean).join(', '))}</small></span></button>`
    )
    .join('');
  list.innerHTML =
    (caption ? `<small class="caption">${esc(caption)}</small>` : '') +
    (problem ? failed(problem, 'retry-search', `data-source="${id}"`) : '') +
    content;
}
function startSearch(input, immediate = false) {
  const id = input.id;
  const term = input.value.trim();
  hideSearches();
  const search = { job: new AbortController(), places: [] };
  state.searches[id] = search;
  const list = $('#' + id + '-list');
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (!term && !immediate) return results(id, cities.slice(0, 5), 'Popular destinations');
  if (term.length < 2) return results(id, [], 'Type at least two characters.');
  list.innerHTML = loading('Finding destinations…');
  search.timer = setTimeout(
    async () => {
      try {
        const matches = await searchCities(term, search.job.signal);
        if (search.job.signal.aborted) return;
        if (matches.length) results(id, matches);
        else results(id, [], 'No destinations found. Try another spelling.');
      } catch {
        if (search.job.signal.aborted) return;
        const matches = localMatches(term);
        results(id, matches, '', matches.length ? 'Offline suggestions' : 'City search unavailable.');
      }
    },
    immediate ? 0 : 320
  );
}

function exploreCards() {
  const favourites = state.db.favourites;
  function tiles(list, group) {
    return list
      .map(
        (c, i) => `<article class="card place-tile">
      <button data-action="explore-place" data-group="${group}" data-index="${i}" class="postcard">
        ${cover(c)}<span>${esc(c.name)}<small>${esc(c.country)}</small></span>
      </button></article>`
      )
      .join('');
  }
  return `<div class="stack">${favourites.length ? `<h2>Favourites</h2><div class="tile-grid">${tiles(favourites, 'favourites')}</div>` : ''}
    <h2>Popular places</h2><div class="tile-grid">${tiles(cities.slice(0, 8), 'popular')}</div></div>`;
}

export { hideSearches, startSearch, exploreCards };
