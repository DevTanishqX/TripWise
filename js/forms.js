import {
  $,
  esc,
  button,
  searchBox,
  options,
  money,
  icon,
  shortDate,
  hour,
  temperature,
} from './ui/states.js';
import { hideSearches } from './features/search.js';
import { state, activeTrip, resetView, place } from './state.js';
import { addDays, currencies, daysBetween, cityKey, uid, selectItems, categories } from './utils.js';
import { showStops, openTrip, update, loadDestination } from './navigation.js';
import { validDate, validCost, overlap, validateActivity } from './validation.js';
import { notify } from './ui/notice.js';
import { sky } from './features/weather.js';
import { condition, suggestion } from './api.js';

const dialog = $('#dialog');
dialog.addEventListener('close', () => {
  // Another dialog may have opened before this close event was delivered.
  state.modalOpen = dialog.open;
});
function showDialog(title, html) {
  hideSearches();
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="card-title dialog-title"><h2 id="dialog-title">${esc(title)}</h2>
    ${button('close', 'Close', 'X')}</div>${html}`;
  dialog.showModal();
  state.modalOpen = true;
  dialog.scrollTop = 0;
}
function field(label, name, value = '', type = 'text', attrs = '') {
  return `<label>${esc(label)}<input name="${name}" value="${esc(value)}" type="${type}" ${attrs}></label>`;
}
function noteBox(value) {
  return `<label>Notes (optional)<textarea rows="2" maxlength="2000" name="notes">${esc(value)}</textarea></label>`;
}
function formEnd(label, destructive = false) {
  return `<p class="form-error" role="alert"></p>
    <div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button>
      <button type="submit" class="${destructive ? 'danger' : 'primary'}">${label}</button>
    </div></form>`;
}
function formError(message) {
  const box = $('.form-error');
  box.textContent = message;
  box.scrollIntoView({ block: 'nearest' });
}
export function choosePlan(page) {
  const saved = state.db.trips.find((trip) => trip.id === state.db.activeId);
  if (!saved) return openTripForm(null, page);
  showDialog(
    'Plan a trip to ' + state.preview.name + '?',
    `<div class="stack">
      <p>You’re previewing a destination. Create a separate trip or open your saved ${page}.</p>
      <button class="primary" data-action="new" data-target="${page}">Plan this trip</button>
      <button class="secondary" data-action="resume" data-target="${page}">Return to ${esc(saved.name)}</button>
    </div>`
  );
}

function openTripForm(t, page = 'dashboard') {
  const today = new Date().toLocaleDateString('sv-SE');
  state.draftStops = t ? [...t.places] : state.preview ? [state.preview] : [];
  const currency = t?.currency || state.db.home;
  showDialog(
    t ? 'Edit trip' : 'New trip',
    `<form id="trip-form" data-target="${page}" data-trip="${t?.id || ''}" novalidate>
    ${field('Trip name', 'name', t?.name, 'text', 'autofocus placeholder="e.g. Spring break" maxlength="100" required')}
    <div class="field-group"><span>Destinations</span><div id="stops"></div>
    ${searchBox('trip-search', 'Find a city to add')}</div>
    <div class="form-grid">
      ${field('Start date', 'start', t?.start || today, 'date', 'required')}
      ${field('End date', 'end', t?.end || addDays(today, 4), 'date', 'required')}
    </div>
    ${t?.items.length ? '<small>Moving the start date shifts all activities by the same number of days.</small>' : ''}
    <div class="form-grid">
      ${field('Budget', 'budget', t?.budget, 'number', 'min="0.01" step="0.01" placeholder="50000" required')}
      <label>Currency<select name="currency" ${t?.items.length ? 'disabled' : ''}>${options(currencies, currency)}</select></label>
    </div>
    ${t?.items.length ? '<small>Currency is fixed while there are activities to avoid relabelling costs.</small>' : ''}
    ${noteBox(t?.notes)}${formEnd(t ? 'Save changes' : 'Create trip')}`
  );
  showStops();
}
function readAmount(form, name) {
  const input = form.elements[name];
  if (input.value.trim() === '' || input.valueAsNumber < 0 || input.validity.stepMismatch) return NaN;
  return Math.round(input.valueAsNumber * 100) / 100;
}
function saveTrip(form) {
  const t = state.db.trips.find((t) => t.id === form.dataset.trip);
  const name = form.elements.name.value.trim();
  const start = form.elements.start.value,
    end = form.elements.end.value;
  const budget = readAmount(form, 'budget'),
    currency = form.elements.currency.value;
  const places = state.draftStops;
  if (!name) return formError('Give this trip a name.');
  if ($('#trip-search').value.trim())
    return formError('Select a matching city or clear the destination search.');
  if (!places.length) return formError('Search for a city and select one result.');
  if (!validDate(start) || !validDate(end) || end < start)
    return formError('Enter valid dates with the end on or after the start.');
  if (!validCost(budget) || budget <= 0 || !currencies.includes(currency))
    return formError('Enter a positive budget and choose a currency.');
  const items = [];
  if (t) {
    for (const a of t.items) {
      const offset = daysBetween(t.start, a.date);
      const stop = places.findIndex((c) => cityKey(c) === cityKey(t.places[a.stop]));
      if (offset > daysBetween(start, end))
        return formError('These dates exclude an activity. Move it first or extend the trip.');
      if (stop < 0)
        return formError('One of your removed cities still has activities. Move those activities first.');
      items.push({ ...a, stop, date: addDays(start, offset) });
    }
  }
  const trip = {
    id: t?.id || uid(),
    created: t?.created || new Date().toISOString(),
    sample: false,
    name,
    start,
    end,
    places,
    items,
    budget,
    currency,
    notes: form.elements.notes.value.trim(),
  };
  if (t) state.db.trips[state.db.trips.indexOf(t)] = trip;
  else state.db.trips.unshift(trip);
  dialog.close();
  const stored = openTrip(trip.id, form.dataset.target);
  if (stored) notify(t ? 'Changes saved' : 'Trip created');
}

function budgetForm() {
  const t = activeTrip();
  showDialog(
    'Edit budget',
    `<form id="budget-form" novalidate>
    ${field('Total budget (' + t.currency + ')', 'budget', t.budget, 'number', 'min="0.01" step="0.01" required')}
    ${formEnd('Save budget')}`
  );
}
function openActivityForm(item) {
  const t = activeTrip();
  const date = item?.date || state.day || t.start;
  const dayItems = selectItems(t, date, '', 'time');
  const lastEnd = dayItems.at(-1)?.end;
  const start = lastEnd && lastEnd < '23:00' ? lastEnd : '09:00';
  const end = String(Number(start.slice(0, 2)) + 1).padStart(2, '0') + start.slice(2);
  const stop = item?.stop ?? state.stop;
  showDialog(
    item ? 'Edit activity' : 'Add activity',
    `<form id="activity-form" data-id="${item?.id || ''}" novalidate>
    ${field('Activity title', 'name', item?.name, 'text', 'autofocus placeholder="e.g. Walking tour" maxlength="100" required')}
    <div class="form-grid">
      ${field('Date', 'date', date, 'date', `min="${t.start}" max="${t.end}" required`)}
      <label>Category<select name="category">${options(Object.keys(categories), item?.category || state.category || 'Sightseeing')}</select></label>
      ${field('Start time', 'start', item?.start || start, 'time', 'required')}
      ${field('End time', 'end', item?.end || end, 'time', 'required')}
    </div>
    <p id="time-warning" class="negative" role="status" hidden></p>
    <label ${t.places.length === 1 ? 'hidden' : ''}>Destination<select name="stop">
      ${t.places.map((c, i) => `<option value="${i}" ${stop === i ? 'selected' : ''}>${esc(c.name)}, ${esc(c.country)}</option>`).join('')}
    </select></label>
    ${field('Location', 'location', item?.location, 'text', 'placeholder="Place or address" maxlength="200" required')}
    <div class="form-grid">
      ${field('Cost (' + t.currency + ')', 'cost', item?.cost ?? 0, 'number', 'min="0" step="0.01" required')}
      <label>Payment<select name="paid">${options(['Planned', 'Paid'], item?.paid ? 'Paid' : 'Planned')}</select></label>
    </div>
    ${noteBox(item?.notes)}
    ${formEnd(item ? 'Save changes' : 'Add activity')}`
  );
}
function previewOverlap(form) {
  const { date, start, end } = form.elements;
  const proposed = { id: form.dataset.id, date: date.value, start: start.value, end: end.value };
  const conflict = proposed.start < proposed.end && overlap(activeTrip().items, proposed);
  const warning = $('#time-warning');
  warning.hidden = !conflict;
  warning.textContent = conflict
    ? 'Overlaps with ' + conflict.name + ' (' + conflict.start + '–' + conflict.end + ')'
    : '';
  form.querySelector('.form-error').textContent = '';
}
function saveActivity(form) {
  const t = activeTrip();
  const data = Object.fromEntries(new FormData(form));
  const item = {
    ...data,
    id: form.dataset.id || uid(),
    name: data.name.trim(),
    location: data.location.trim(),
    paid: data.paid === 'Paid',
    stop: Number(data.stop),
    cost: readAmount(form, 'cost'),
    notes: data.notes.trim(),
  };
  const error = validateActivity(t, item);
  if (error) return formError(error);
  const index = t.items.findIndex((i) => i.id === item.id);
  if (index >= 0) t.items[index] = item;
  else t.items.push(item);
  if (state.day) state.day = item.date;
  if (state.category && state.category !== item.category) state.category = '';
  dialog.close();
  update(index >= 0 ? 'Activity updated' : 'Activity added');
}
function activityDetails(item) {
  const t = activeTrip();
  const city = t.places[item.stop];
  const target = encodeURIComponent([item.location, city.name, city.country].join(', '));
  showDialog(
    item.name,
    `<article class="activity-details" data-id="${item.id}">
    <p>${esc(item.category)} · ${money(item.cost, t.currency)} · ${item.paid ? 'Paid' : 'Planned'}</p>
    <p class="row">${icon('CalendarDays')}${shortDate(item.date)} · ${hour(item.start)} – ${hour(item.end)}</p>
    <p class="row">${icon('MapPin')}${esc(item.location)}, ${esc(city.name)}</p>
    <a class="text-btn" href="https://www.google.com/maps/dir/?api=1&amp;destination=${target}" rel="noopener noreferrer" target="_blank">Get directions ${icon('ExternalLink', 15)}</a>
    <p class="note">${esc(item.notes)}</p>
    <div class="form-actions"><button class="danger" data-action="delete-activity">Delete</button>
    <button class="primary" data-action="edit-activity">${icon('Pencil', 17)} Edit activity</button></div></article>`
  );
}
function confirmDelete(item, type) {
  const trip = type === 'trip';
  showDialog(
    'Delete ' + type + '?',
    `<form id="delete-form" data-type="${type}" data-id="${item.id}">
    <p>Delete “${esc(item.name)}”${trip ? ' and all its activities' : ''}? This cannot be undone.</p>
    ${formEnd('Delete ' + type, true)}`
  );
}
function removeData(form) {
  const id = form.dataset.id;
  dialog.close();
  if (form.dataset.type === 'trip') {
    state.db.trips = state.db.trips.filter((t) => t.id !== id);
    if (state.db.activeId === id) {
      state.db.activeId = state.db.trips[0]?.id || null;
      state.preview = null;
      resetView();
      loadDestination();
    }
    update('Trip deleted');
  } else {
    const t = activeTrip();
    t.items = t.items.filter((item) => item.id !== id);
    update('Activity deleted');
  }
}
function weatherDetails() {
  const w = state.weather;
  if (!w) return;
  const d = w.days[state.forecast];
  showDialog(
    'Weather in ' + place().name,
    `
    <p>${w.sample ? 'Sample forecast' : w.updated ? 'Local observation at ' + w.updated : 'Seven-day forecast'}</p>
    <h3>${shortDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
    <div class="compare-weather">${sky(d.code)}<strong>${temperature(d.high)} / ${temperature(d.low)}</strong> ${condition(d.code)[0]}</div>
    <p>Rain chance · ${d.rain ?? '—'}%</p>
    <p>Sunrise · ${hour(d.rise)} &nbsp; Sunset · ${hour(d.set)}</p>
    <p class="note">${suggestion(d)}</p>
    <button class="secondary full" data-action="reload-weather">Refresh weather</button>`
  );
}

export {
  dialog,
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
};
