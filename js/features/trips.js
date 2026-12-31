// Saved Trips Management (Create, Edit, Open, Duplicate, Delete)
import { state, notify } from '../state.js';
import { savePersistedData } from '../storage.js';
import { addDaysISO, escapeHtml, formatCurrency, formatDate, generateId, getTodayISO } from '../utils.js';
import { validateTripForm } from '../validation.js';
import { clearSearchDropdown } from './search.js';
import { renderEmptyState, showToast, showModal, closeModal } from '../ui/states.js';

export function setTripDestination(city) {
  clearSearchDropdown('trip');
  state.tripDestination = city;
  document.getElementById('tripFormError').classList.add('hidden');
  const input = document.getElementById('tripDestination');
  input.value = city ? [city.name, city.region, city.country].filter(Boolean).join(', ') : '';
  document.getElementById('tripDestinationHint').textContent = city
    ? 'City selected. Type another name to change it.'
    : 'Type at least two letters, then choose a city.';
}

export function openTripModal(trip = null) {
  const modal = document.getElementById('tripModal');
  const title = document.getElementById('tripModalTitle');
  const errEl = document.getElementById('tripFormError');
  if (!modal) return;

  if (errEl) errEl.classList.add('hidden');
  title.textContent = trip ? 'Edit Trip' : 'Create New Trip';

  document.getElementById('tripId').value = trip?.id || '';
  document.getElementById('tripName').value = trip?.name || (state.selectedDestination ? `Trip to ${state.selectedDestination.name}` : '');
  document.getElementById('tripStartDate').value = trip?.startDate || getTodayISO();
  document.getElementById('tripEndDate').value = trip?.endDate || addDaysISO(getTodayISO(), 4);
  document.getElementById('tripBudget').value = trip?.budget ?? 50000;
  document.getElementById('tripCurrency').value = trip?.currency || state.defaultCurrency || 'INR';
  document.getElementById('tripNotes').value = trip?.notes || '';

  setTripDestination(trip ? trip.destination : state.selectedDestination);
  showModal('tripModal', 'tripName');
}

export function handleTripFormSubmit() {
  const id = document.getElementById('tripId').value;
  const errEl = document.getElementById('tripFormError');

  const data = {
    name: document.getElementById('tripName').value.trim(),
    startDate: document.getElementById('tripStartDate').value,
    endDate: document.getElementById('tripEndDate').value,
    budget: document.getElementById('tripBudget').value,
    destination: state.tripDestination,
    currency: document.getElementById('tripCurrency').value,
    notes: document.getElementById('tripNotes').value.trim(),
  };

  const existing = state.trips.find((trip) => trip.id === id);
  let error = validateTripForm(data);
  if (!error && existing?.activities.some((a) => a.date < data.startDate || a.date > data.endDate)) {
    error = 'These dates would exclude saved activities. Move those activities first or widen the date range.';
  }
  if (error) {
    errEl.textContent = error;
    errEl.classList.remove('hidden');
    return false;
  }
  errEl.classList.add('hidden');

  data.budget = Number(data.budget);
  if (existing) {
    Object.assign(existing, data);
    showToast(`Updated "${existing.name}"`, 'success');
  } else {
    const newTrip = {
      id: generateId('trip'),
      ...data,
      activities: [],
      createdAt: new Date().toISOString(),
    };
    state.trips.unshift(newTrip);
    state.activeTripId = newTrip.id;
    showToast(`Created trip "${newTrip.name}"`, 'success');
  }

  savePersistedData(state);
  closeModal();
  notify(!existing || existing.id === state.activeTripId ? 'activeTrip' : 'trips');
  return true;
}

export function duplicateTrip(tripId) {
  const orig = state.trips.find((t) => t.id === tripId);
  if (!orig) return;
  if (!orig.destination || orig.budget <= 0) {
    showToast('Choose a destination and positive budget before duplicating this trip.', 'warning');
    openTripModal(orig);
    return;
  }

  const copy = {
    ...structuredClone(orig),
    id: generateId('trip'),
    name: `${orig.name} (Copy)`,
    createdAt: new Date().toISOString(),
  };
  copy.activities = copy.activities.map((a) => ({ ...a, id: generateId('act') }));

  state.trips.unshift(copy);
  state.activeTripId = copy.id;
  savePersistedData(state);
  notify('activeTrip');
  showToast(`Duplicated "${orig.name}"`, 'success');
}

export function deleteTrip(tripId) {
  const idx = state.trips.findIndex((t) => t.id === tripId);
  if (idx === -1) return;
  const name = state.trips[idx].name;
  state.trips.splice(idx, 1);
  const wasActive = state.activeTripId === tripId;
  if (wasActive) {
    state.activeTripId = state.trips[0]?.id || null;
  }
  savePersistedData(state);
  notify(wasActive ? 'activeTrip' : 'trips');
  showToast(`Deleted "${name}"`, 'info');
}

export function renderSavedTrips() {
  const container = document.getElementById('savedTripsContainer');
  const countBadge = document.getElementById('savedTripsCount');
  if (countBadge) countBadge.textContent = String(state.trips.length);
  if (!container) return;

  if (!state.trips.length) {
    renderEmptyState(
      container,
      'You have not created any trips yet',
      'Create a trip to organize your destination, budget, and day-wise itinerary activities.',
      '<button type="button" class="btn btn-primary btn-sm" id="emptyCreateTripBtn">+ Create Your First Trip</button>'
    );
    return;
  }

  container.innerHTML = state.trips
    .map((trip) => {
      const isActive = trip.id === state.activeTripId;
      const spent = trip.activities.reduce((sum, a) => sum + (Number(a.cost) || 0), 0);
      return `
        <article class="trip-card ${isActive ? 'active-trip' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
            <div>
              <h3>${escapeHtml(trip.name)}</h3>
              <p class="text-muted">${trip.destination ? escapeHtml(`${trip.destination.name}, ${trip.destination.country}`) : 'No destination linked'}</p>
            </div>
            ${isActive ? '<span class="badge">Active</span>' : ''}
          </div>
          <div class="text-muted" style="font-size:0.84rem;">
            <div>${escapeHtml(formatDate(trip.startDate, { month: 'short', day: 'numeric' }))} – ${escapeHtml(formatDate(trip.endDate, { month: 'short', day: 'numeric', year: 'numeric' }))}</div>
            <div>Budget: <strong>${escapeHtml(formatCurrency(trip.budget, trip.currency))}</strong> · Spent: ${escapeHtml(formatCurrency(spent, trip.currency))}</div>
            <div>${trip.activities.length} ${trip.activities.length === 1 ? 'activity' : 'activities'}</div>
          </div>
          ${trip.notes ? `<p class="text-muted" style="font-size:0.82rem;">${escapeHtml(trip.notes)}</p>` : ''}
          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-open-trip="${escapeHtml(trip.id)}">Open</button>
            <button type="button" class="btn btn-secondary btn-sm" data-edit-trip="${escapeHtml(trip.id)}">Edit</button>
            <button type="button" class="btn btn-secondary btn-sm" data-dup-trip="${escapeHtml(trip.id)}">Duplicate</button>
            <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-trip="${escapeHtml(trip.id)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');
}
