import { hideSearches, startSearch } from './features/search.js';
import {
  dialog,
  choosePlan,
  openTripForm,
  confirmDelete,
  budgetForm,
  openActivityForm,
  activityDetails,
  weatherDetails,
  showDialog,
  saveTrip,
  saveActivity,
  removeData,
  readAmount,
  formError,
  previewOverlap,
} from './forms.js';
import {
  state,
  db,
  resetView,
  place,
  activeTrip,
  isFavourite,
  unreadable,
  storageWarning,
} from './state.js';
import {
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
} from './navigation.js';
import { $, icon, localTime } from './ui/states.js';
import { duplicateTrip, exampleTrip, cityKey, cities } from './utils.js';
import { exportTrips } from './features/trips.js';
import { previousBackup } from './storage.js';
import { printItinerary } from './features/itinerary.js';
import { render } from './ui/pages.js';
import { renderWeather, refreshWeather } from './features/weather.js';
import { refreshComparison, loadComparison } from './features/compare.js';
import { convert, readConverter } from './features/currency.js';
import { notify } from './ui/notice.js';
import { drawMap, mapView } from './ui/map.js';
import { cityFacts, renderHeader } from './ui/layout.js';
import { validCost } from './validation.js';
import { requestEvents } from './api.js';

requestEvents.addEventListener('change', () => {
  const busy = state.pendingRequests > 0;
  const refresh = $('#refresh');
  refresh.classList.toggle('spin', busy);
  refresh.setAttribute('aria-busy', String(busy));
});

// Event delegation lets new cards work immediately after a list is redrawn.
document.addEventListener('click', (event) => {
  if (!event.target.closest('.searchbox')) hideSearches();
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  }
  const btn = event.target.closest('button');
  if (!btn) return;
  const data = btn.dataset;
  if (data.page) {
    if (state.preview && ['itinerary', 'budget'].includes(data.page)) {
      closeMenu();
      return choosePlan(data.page);
    }
    return navigate(data.page);
  }
  const i = Number(data.index);
  const city = place();
  const tripId = btn.closest('[data-trip]')?.dataset.trip;
  const trip = tripId ? db.trips.find((t) => t.id === tripId) : activeTrip();
  const itemId = btn.closest('[data-id]')?.dataset.id;
  const item = trip?.items.find((a) => a.id === itemId);
  switch (data.action) {
    case 'menu':
      document.body.classList.add('menu-open');
      $('#shade').hidden = false;
      break;
    case 'close-menu':
      closeMenu();
      break;
    case 'close':
      dialog.close();
      break;
    case 'theme':
      db.theme = db.theme === 'dark' ? 'light' : 'dark';
      $('#theme').innerHTML = icon(db.theme === 'dark' ? 'Sun' : 'Moon');
      update();
      break;
    case 'new':
      openTripForm(null, data.target);
      break;
    case 'resume':
      dialog.close();
      openTrip(db.activeId, data.target);
      break;
    case 'remove-stop':
      state.draftStops.splice(i, 1);
      showStops();
      break;
    case 'open-trip':
      openTrip(trip.id);
      break;
    case 'edit-trip':
      openTripForm(trip);
      break;
    case 'delete-trip':
      confirmDelete(trip, 'trip');
      break;
    case 'duplicate':
      db.trips.unshift(duplicateTrip(trip));
      update('A separate copy has been saved');
      break;
    case 'export':
      exportTrips(trip, 'tripwise-' + trip.name.replace(/[^\w-]/g, '-'));
      break;
    case 'old-data':
      exportTrips(previousBackup(), 'tripwise-previous-site');
      break;
    case 'budget-category':
      state.day = '';
      state.category = data.category;
      navigate('itinerary');
      break;
    case 'export-all':
      exportTrips(db, 'tripwise-all');
      break;
    case 'print':
      printItinerary();
      break;
    case 'example': {
      let example = db.trips.find((t) => t.sample);
      if (!example) {
        example = exampleTrip();
        db.trips.unshift(example);
      }
      openTrip(example.id);
      break;
    }
    case 'edit-budget':
      budgetForm();
      break;
    case 'add-activity':
      openActivityForm(null);
      break;
    case 'activity-info':
      activityDetails(item);
      break;
    case 'edit-activity':
      openActivityForm(item);
      break;
    case 'delete-activity':
      confirmDelete(item, 'activity');
      break;
    case 'paid':
      item.paid = !item.paid;
      update(item.paid ? 'Marked as paid' : 'Marked as planned');
      break;
    case 'up':
      moveItem(item.id, null, -1);
      break;
    case 'down':
      moveItem(item.id, null, 1);
      break;
    case 'day':
      state.day = data.date;
      render();
      break;
    case 'unit':
      db.unit = data.unit;
      persist();
      renderWeather();
      break;
    case 'forecast':
      state.forecast = i;
      renderWeather();
      break;
    case 'weather-details':
      weatherDetails();
      break;
    case 'refresh':
      if (state.page === 'compare') refreshComparison();
      else {
        refreshWeather();
        convert();
        if (!$('#weather') && !$('#converted')) notify('Refreshing destination data');
      }
      break;
    case 'reload-weather':
      dialog.close();
      refreshWeather();
      break;
    case 'rate':
      convert();
      break;
    case 'swap': {
      const fx = state.fx;
      [fx.from, fx.to] = [fx.to, fx.from];
      $('#convert-form').elements.from.value = fx.from;
      $('#convert-form').elements.to.value = fx.to;
      convert();
      break;
    }
    case 'stop':
      state.stop = i;
      loadDestination();
      navigate('dashboard');
      break;
    case 'map-retry':
    case 'zoom-in':
    case 'zoom-out': {
      const map = btn.closest('.map');
      const change = data.action === 'map-retry' ? 0 : data.action === 'zoom-in' ? 1 : -1;
      drawMap(map, Number(map.dataset.zoom) + change);
      break;
    }
    case 'details':
      showDialog(city.name + ', ' + city.country, cityFacts(city) + mapView(city));
      drawMap(dialog.querySelector('.map'));
      break;
    case 'favourite':
      if (isFavourite(city)) db.favourites = db.favourites.filter((c) => cityKey(c) !== cityKey(city));
      else db.favourites.unshift(city);
      update(isFavourite(city) ? 'Added to favourites' : 'Removed from favourites');
      break;
    case 'spot':
      previewCity(db.favourites.length ? db.favourites[i] : [cities[1], cities[2], cities[3]][i]);
      break;
    case 'explore-place':
      previewCity(data.group === 'favourites' ? db.favourites[i] : cities[i]);
      break;
    case 'choose':
      chooseCity(data.source, i);
      break;
    case 'retry-search':
      startSearch($('#' + data.source), true);
      break;
    case 'compare-refresh':
      loadComparison(i);
      break;
    case 'compare-open':
      previewCity(state.compare[i].city);
      break;
  }
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'convert-form') {
    readConverter();
    convert();
  }
  if (form.id === 'trip-form') saveTrip(form);
  if (form.id === 'activity-form') saveActivity(form);
  if (form.id === 'delete-form') removeData(form);
  if (form.id === 'budget-form') {
    const n = readAmount(form, 'budget');
    if (!validCost(n) || n <= 0) return formError('Enter a positive budget.');
    if (Number(state.fx.amount) === activeTrip().budget && state.fx.from === activeTrip().currency) {
      state.fx.amount = n;
    }
    activeTrip().budget = n;
    dialog.close();
    update('Budget updated');
  }
});
document.addEventListener('input', (event) => {
  const input = event.target;
  if (input.form?.id === 'activity-form') previewOverlap(input.form);
  if (input.dataset.search) startSearch(input);
  if (input.closest('#convert-form')) readConverter();
});
document.addEventListener('change', (event) => {
  const input = event.target;
  switch (input.id) {
    case 'category-filter':
      state.category = input.value;
      render();
      break;
    case 'date-filter':
      if (!input.validity.valid) {
        input.value = state.day;
        notify('Choose a date within the trip.');
        return;
      }
      state.day = input.value;
      render();
      break;
    case 'sort-filter':
      state.sort = input.value;
      render();
      break;
    case 'home-currency':
      db.home = input.value;
      loadDestination();
      update('Home currency saved');
      break;
    case 'temp-unit':
      db.unit = input.value;
      update();
      break;
  }
});
document.addEventListener('focusin', (event) => {
  if (event.target.dataset.search) startSearch(event.target);
  else if (!event.target.closest('.searchbox')) hideSearches();
});
document.addEventListener('keydown', (event) => {
  const el = event.target;
  if (event.key === '/' && !state.modalOpen && !el.matches('input,textarea,select')) {
    event.preventDefault();
    $('#global').focus();
  }
  const box = el.closest('.searchbox');
  if (box) {
    const list = box.querySelector('.result-list');
    const input = box.querySelector('input');
    const rows = [...box.querySelectorAll('[data-action="choose"]')];
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      hideSearches();
      return;
    }
    if (event.key === 'Enter' && el === input) {
      event.preventDefault();
      if (input.value.trim().length >= 2 && rows.length && !list.hidden) rows[0].click();
      else startSearch(input, true);
    }
    if (['ArrowDown', 'ArrowUp'].includes(event.key) && !list.hidden && rows.length) {
      event.preventDefault();
      const index = rows.indexOf(el);
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      rows[(next + rows.length) % rows.length].focus();
    }
  }
  if (event.key === 'Escape') {
    closeMenu();
    hideSearches();
  }
});
document.addEventListener('dragstart', (event) => {
  const card = event.target.closest('[draggable="true"]');
  if (card) event.dataTransfer.setData('text/plain', card.dataset.id);
});
document.addEventListener('dragover', (event) => {
  if (event.target.closest('[draggable="true"]')) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  const target = event.target.closest('[draggable="true"]');
  if (!target) return;
  event.preventDefault();
  moveItem(event.dataTransfer.getData('text/plain'), target.dataset.id, 0);
});
setInterval(() => {
  document.querySelectorAll('[data-zone]').forEach((el) => (el.textContent = localTime(el.dataset.zone)));
}, 15000);

renderHeader();
resetView();
loadDestination();
render();
if ((unreadable || persist()) && storageWarning) notify(storageWarning);
