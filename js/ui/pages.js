import { activeTrip, place, state } from '../state.js';
import { heading, newButton, esc, options, icon, $ } from './states.js';
import { exploreCards } from '../features/search.js';
import { hero, cityFacts, renderSide } from './layout.js';
import { budgetCard, budgetPage } from '../features/budget.js';
import { itinerary, itineraryPage } from '../features/itinerary.js';
import { mapView, drawMap } from './map.js';
import { converter, renderConversion } from '../features/currency.js';
import { currencies } from '../utils.js';
import { legacyBackupAvailable } from '../storage.js';
import { savedPage } from '../features/trips.js';
import { comparisonPage, renderComparison } from '../features/compare.js';
import { renderWeather } from '../features/weather.js';

function dashboard() {
  const t = activeTrip(),
    c = place();
  if (!c) return heading('Where to next?', 'Search for a city to get started.') + exploreCards();
  return `${hero()}<div class="dashboard-grid">
    <section id="weather" class="card"></section>
    ${t ? budgetCard(t) : `<section class="card about"><h2>Destination details</h2>${cityFacts(c)}${newButton('Plan this trip')}</section>`}
    ${t ? itinerary(t) : `<section class="card"><h2>Explore ${esc(c.name)}</h2>${mapView(c)}</section>`}
    ${converter()}
  </div>`;
}

function settingsPage() {
  const db = state.db;
  return (
    heading('Settings', 'Preferences for this browser.') +
    `<section class="card settings">
    <div class="between"><h2>Dark mode</h2><button class="secondary" data-action="theme">${db.theme === 'dark' ? 'Turn off' : 'Turn on'}</button></div>
    <label>Home currency<select id="home-currency">${options(currencies, db.home)}</select></label>
    <label>Temperature unit<select id="temp-unit">${options(['C', 'F'], db.unit)}</select></label>
    <h2>Trip data</h2><p>Trips and favourites stay in this browser. Export a copy before you clear your browser data.</p>
    <button class="secondary" data-action="export-all">${icon('Download')} Export all trips</button>
    <button class="secondary" data-action="example">Load a sample trip</button>
    ${legacyBackupAvailable() ? '<button class="text-btn" data-action="old-data">Download previous site backup</button>' : ''}
    </section>`
  );
}
function render() {
  renderSide();
  document.title = (place()?.name ? place().name + ' · ' : '') + 'TripWise';
  const city = place();
  const current = $('.current-place');
  current.hidden = !city;
  current.innerHTML = city ? icon('MapPin', 15) + '<span>' + esc(city.name) + '</span>' : '';
  current.title = city ? 'Dashboard · ' + city.name + ', ' + city.country : '';
  document.documentElement.dataset.theme = state.db.theme;
  const pages = {
    dashboard,
    itinerary: itineraryPage,
    saved: savedPage,
    budget: budgetPage,
    explore: () => heading('Explore', 'Search for a city or pick a destination below.') + exploreCards(),
    compare: comparisonPage,
    settings: settingsPage,
  };
  $('#main').innerHTML =
    pages[state.page]() +
    `<footer>Location and weather by
    <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> and
    <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> · Rates by
    <a href="https://frankfurter.dev/" target="_blank" rel="noopener">Frankfurter</a></footer>`;
  drawMap($('#main .map'));
  renderWeather();
  renderConversion();
  if (state.page === 'compare') state.compare.forEach((entry, i) => renderComparison(i));
}

export { render };
