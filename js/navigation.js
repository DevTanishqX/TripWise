import { notify } from './ui/notice.js';
import { render } from './ui/pages.js';
import { $, esc, button } from './ui/states.js';
import { hideSearches } from './features/search.js';
import { state, place, resetView, activeTrip } from './state.js';
import { cities, countryMoney, cityKey } from './utils.js';
import { refreshComparison, loadComparison } from './features/compare.js';
import { refreshWeather } from './features/weather.js';
import { convert } from './features/currency.js';
import { storageKey } from './storage.js';

function update(message) {
  if (persist() && message) notify(message);
  render();
}

function closeMenu() {
  document.body.classList.remove('menu-open');
  $('#shade').hidden = true;
}
function navigate(page) {
  closeMenu();
  hideSearches();
  if (state.page === 'compare') state.compare.forEach((entry) => entry.job?.abort());
  state.page = page;
  if (page === 'dashboard') {
    state.category = '';
    state.sort = 'time';
  }
  if (page === 'compare' && place() && !state.compared) {
    state.compare[0].city = place();
    state.compare[1].city = place().code === 'FR' ? cities[3] : cities[1];
    state.compared = true;
  }
  render();
  window.scrollTo(0, 0);
  if (page === 'compare') refreshComparison();
  if (page === 'explore') $('#global').focus();
}
function openTrip(id, page = 'dashboard') {
  state.preview = null;
  state.db.activeId = id;
  resetView();
  const stored = persist();
  loadDestination();
  navigate(page);
  return stored;
}
function previewCity(city) {
  // Browsing another city never changes the itinerary of a saved trip.
  state.preview = city;
  resetView();
  loadDestination();
  navigate('dashboard');
}
function loadDestination() {
  const c = place();
  const from = activeTrip()?.currency || state.db.home;
  const local = countryMoney[c?.code];
  const to = local && local !== from ? local : from === 'USD' ? 'EUR' : 'USD';
  state.fx.controller?.abort();
  state.fx = { from, to, amount: activeTrip()?.budget || 1000 };
  state.weather = null;
  state.weatherError = false;
  state.forecast = 0;
  if (c) refreshWeather();
  else state.weatherJob?.abort();
  convert();
}

function chooseCity(id, i) {
  const city = state.searches[id].places[i];
  if (!city) return;
  hideSearches();
  $('#' + id).value = '';
  if (id === 'trip-search') {
    if (!state.draftStops.some((c) => cityKey(c) === cityKey(city))) state.draftStops.push(city);
    showStops();
    $('.form-error').textContent = '';
  } else if (id.startsWith('compare')) {
    const index = Number(id.slice(-1));
    state.compare[index].city = city;
    loadComparison(index);
  } else previewCity(city);
}

function moveItem(id, targetId, direction) {
  const t = activeTrip();
  const item = t.items.find((a) => a.id === id);
  if (!item || state.sort !== 'manual' || state.category) return;
  const group = t.items.filter((a) => a.date === item.date);
  const target = direction
    ? group[group.indexOf(item) + direction]
    : group.find((a) => a.id === targetId);
  if (!target || item === target) return;
  const index = t.items.indexOf(target);
  t.items.splice(t.items.indexOf(item), 1);
  t.items.splice(index, 0, item);
  update();
}

function showStops() {
  $('#stops').innerHTML = state.draftStops
    .map(
      (c, i) => `<span class="chip">${esc(c.name)}, ${esc(c.code)}
    ${button('remove-stop', 'Remove ' + c.name, 'X', `data-index="${i}"`)}</span>`
    )
    .join('');
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state.db));
    return true;
  } catch {
    notify('This browser could not save changes. Export your trips before leaving.');
    return false;
  }
}

export {
  loadDestination,
  navigate,
  closeMenu,
  update,
  showStops,
  openTrip,
  moveItem,
  persist,
  previewCity,
  chooseCity,
};
