// Saved Trips Management (Create, Edit, Open, Duplicate, Delete)
import { state, getActiveTrip, notify } from '../state.js';
import { savePersistedData } from '../storage.js';
import { addDaysISO, escapeHtml, formatCurrency, formatDate, generateId, getTodayISO } from '../utils.js';
import { validateTripForm } from '../validation.js';
import { renderEmptyState, showToast } from '../ui/states.js';

export function ensureActiveTrip() {
  let trip = getActiveTrip();
  if (trip) return trip;
  if (state.trips.length) {
    state.activeTripId = state.trips[0].id;
    return state.trips[0];
  }
  return null;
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

  modal.classList.remove('hidden');
  document.getElementById('tripName').focus();
}

export function handleTripFormSubmit() {
  const id = document.getElementById('tripId').value;
  const errEl = document.getElementById('tripFormError');

  const data = {
    name: document.getElementById('tripName').value.trim(),
    startDate: document.getElementById('tripStartDate').value,
    endDate: document.getElementById('tripEndDate').value,
    budget: Number(document.getElementById('tripBudget').value),
    currency: document.getElementById('tripCurrency').value,
    notes: document.getElementById('tripNotes').value.trim(),
  };

  const error = validateTripForm(data);
  if (error) {
    errEl.textContent = error;
    errEl.classList.remove('hidden');
    return false;
  }
  errEl.classList.add('hidden');

  if (id) {
    const existing = state.trips.find((t) => t.id === id);
    if (existing) {
      Object.assign(existing, data);
      showToast(`Updated "${existing.name}"`, 'success');
    }
  } else {
    const newTrip = {
      id: generateId('trip'),
      ...data,
      destination: state.selectedDestination ? { ...state.selectedDestination } : null,
      activities: [],
      createdAt: new Date().toISOString(),
    };
    state.trips.unshift(newTrip);
    state.activeTripId = newTrip.id;
    showToast(`Created trip "${newTrip.name}"`, 'success');
  }

  savePersistedData(state);
  document.getElementById('tripModal').classList.add('hidden');
  notify('trips');
  return true;
}

export function duplicateTrip(tripId) {
  const orig = state.trips.find((t) => t.id === tripId);
  if (!orig) return;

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
  notify('trips');
  showToast(`Duplicated "${orig.name}"`, 'success');
}

export function deleteTrip(tripId) {
  const idx = state.trips.findIndex((t) => t.id === tripId);
  if (idx === -1) return;
  const name = state.trips[idx].name;
  state.trips.splice(idx, 1);
  if (state.activeTripId === tripId) {
    state.activeTripId = state.trips[0]?.id || null;
  }
  savePersistedData(state);
  notify('trips');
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
