import { $, button, searchBox, icon, cover, esc, tripDates, clock, localTime } from './states.js';
import { state, activeTrip, place, isFavourite } from '../state.js';
import { cities, duration } from '../utils.js';

const views = [
  ['dashboard', 'Dashboard', 'LayoutDashboard'],
  ['explore', 'Explore', 'Compass'],
  ['itinerary', 'Itinerary', 'CalendarDays'],
  ['budget', 'Budget', 'Wallet'],
  ['compare', 'Compare', 'GitCompareArrows'],
  ['saved', 'Saved trips', 'Bookmark'],
];
function renderHeader() {
  $('#topbar').innerHTML = `
    <button class="brand" data-page="dashboard" aria-label="TripWise home"><img src="assets/compass.svg" alt="">TripWise</button>
    ${button('menu', 'Open navigation', 'Menu', '', 'icon-btn mobile')}
    ${searchBox('global', 'Search destinations...', true)}
    <div class="top-actions">
      <button class="current-place" data-page="dashboard" hidden></button>
      <button data-page="saved" class="quiet quick">${icon('Bookmark', 18)} Saved trips</button>
      <button data-page="compare" class="quiet quick">${icon('GitCompareArrows', 18)} Compare</button>
      <span class="divider"></span>
      ${button('refresh', 'Refresh weather and rates', 'RefreshCw', 'id="refresh"')}
      ${button('theme', 'Switch colour theme', state.db.theme === 'dark' ? 'Sun' : 'Moon', 'id="theme"')}
      <button data-action="new" class="primary new-trip" aria-label="New trip">${icon('Plus', 19)}<span>New trip</span></button>
    </div>`;
}
function renderSide() {
  const links = [
    ['dashboard', 'Home', 'LayoutDashboard'],
    ['itinerary', 'Itinerary', 'CalendarDays'],
    ['budget', 'Budget', 'Wallet'],
    ['compare', 'Compare', 'GitCompareArrows'],
    ['saved', 'Trips', 'Bookmark'],
  ];
  $('#mobile-tabs').innerHTML = links
    .map(
      ([page, label, symbol]) =>
        `<button data-page="${page}" ${state.page === page ? 'aria-current="page"' : ''}>${icon(symbol, 20)}${label}</button>`
    )
    .join('');

  const favourites = state.db.favourites.length > 0;
  const spots = favourites ? state.db.favourites : [cities[1], cities[2], cities[3]];
  $('#sidebar').innerHTML = `
    <nav>${views
      .map(
        ([key, label, symbol]) => `<button data-page="${key}"
      ${state.page === key ? 'aria-current="page"' : ''}>${icon(symbol, 20)}${label}
      ${key === 'saved' ? `<span class="count">${state.db.trips.length}</span>` : ''}</button>`
      )
      .join('')}</nav>
    <section class="spots">
      <h3>${favourites ? 'Favourites' : 'Popular places'}</h3>
      ${spots
        .slice(0, 4)
        .map(
          (c, i) => `<button data-action="spot" data-index="${i}">
        <span class="thumb">${cover(c)}</span><span>${esc(c.name)}</span></button>`
        )
        .join('')}
      ${spots.length > 4 ? '<button class="text-btn" data-page="explore">See all favourites</button>' : ''}
    </section>
    <div class="side-bottom">
      <div class="travel-art" aria-hidden="true">
        <svg viewBox="0 0 210 95"><path d="M -10 85 Q 25 42 68 69 C122 100 118 33 81 47 S114 92 162 27"
        fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 5"/>
        <g transform="translate(145,5) rotate(-10)" fill="currentColor">${icon('Plane', 36)}</g></svg>
      </div>
      <button data-page="settings" ${state.page === 'settings' ? 'aria-current="page"' : ''}>${icon('Settings', 20)} Settings</button>
    </div>`;
}
function hero() {
  const t = activeTrip();
  const city = place();
  const fav = isFavourite(city);
  return `<section class="hero">${cover(city)}
    <div class="hero-top">
      ${
        t
          ? `<button class="glass badge" data-page="saved">${icon('Luggage', 16)}
        ${t.sample ? 'Sample trip' : esc(t.name)} ${icon('ChevronDown', 15)}</button>`
          : `<button class="glass badge" data-page="explore">${icon('Compass', 16)} Explore</button>`
      }
      <div class="row">
        ${button('favourite', fav ? 'Remove from favourites' : 'Add to favourites', 'Heart', '', fav ? 'glass icon-btn liked' : 'glass icon-btn')}
        ${t ? button('edit-trip', 'Edit trip', 'Pencil', '', 'glass icon-btn') : ''}
      </div>
    </div>
    <div class="hero-main">
      <h1>${esc(city.name)}, ${esc(city.country)}</h1>
      <div class="hero-meta">
        ${
          t
            ? `<span>${icon('CalendarDays', 18)} ${tripDates(t)}</span><b>·</b>
          <span>${duration(t)} day${duration(t) > 1 ? 's' : ''}</span><i></i>`
            : ''
        }
        <span>${icon('Clock', 17)} ${clock(city.zone)} local</span>
      </div>
    </div>
    <button class="glass map-button" data-action="details" aria-label="View map">${icon('Map', 17)} <span>View map</span></button>
  </section>
  ${
    t?.places.length > 1
      ? `<div class="tabs stops">${t.places
          .map(
            (p, i) => `<button data-action="stop" data-index="${i}"
    class="${i === state.stop ? 'active' : ''}">${icon('MapPin', 16)} ${esc(p.name)}</button>`
          )
          .join('')}</div>`
      : ''
  }`;
}

// The sun and cloud icons share the same drawing, at two different scales.

function cityFacts(c) {
  const info = [
    ['Region', c.region || c.country],
    ['Time zone', c.zone],
    ['Local time', localTime(c.zone)],
    ['Latitude', c.lat.toFixed(4) + '°'],
    ['Longitude', c.lon.toFixed(4) + '°'],
  ];
  if (Number(c.population) > 0) info.push(['Population', Number(c.population).toLocaleString()]);
  return `<dl class="facts">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${k === 'Local time' ? clock(c.zone) : esc(v)}</dd></div>`).join('')}</dl>`;
}

export { cityFacts, renderHeader, hero, renderSide };
