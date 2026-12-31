// Itinerary Builder (CRUD, Filtering, Sorting, Overlap Detection)
import { state, getActiveTrip, notify } from '../state.js';
import { savePersistedData } from '../storage.js';
import { escapeHtml, formatCurrency, formatDate, generateId, getTodayISO, timeToMinutes } from '../utils.js';
import { detectAllOverlaps, findOverlappingActivities, validateActivityForm } from '../validation.js';
import { renderEmptyState, showToast, showModal, closeModal } from '../ui/states.js';
import { openTripModal } from './trips.js';

export function openActivityModal(activity = null) {
  const trip = getActiveTrip();
  if (!trip) {
    showToast('Create a trip first before adding activities.', 'warning');
    openTripModal();
    return;
  }

  const modal = document.getElementById('activityModal');
  const title = document.getElementById('activityModalTitle');
  const errEl = document.getElementById('activityFormError');
  const warnEl = document.getElementById('activityOverlapWarning');
  if (!modal) return;

  errEl.classList.add('hidden');
  warnEl.classList.add('hidden');
  title.textContent = activity ? 'Edit Activity' : 'Add Activity';

  document.getElementById('activityId').value = activity?.id || '';
  document.getElementById('activityTitle').value = activity?.title || '';
  document.getElementById('activityTripName').textContent = `${trip.name} · ${trip.currency}`;
  const date = document.getElementById('activityDate');
  date.min = trip.startDate;
  date.max = trip.endDate;
  date.value = activity?.date || trip.startDate || getTodayISO();
  document.getElementById('activityCategory').value = activity?.category || 'Sightseeing';
  document.getElementById('activityStartTime').value = activity?.startTime || '10:00';
  document.getElementById('activityEndTime').value = activity?.endTime || '12:00';
  document.getElementById('activityLocation').value = activity?.location || (trip.destination?.name || '');
  document.getElementById('activityCost').value = activity?.cost ?? 0;
  document.getElementById('activityNotes').value = activity?.notes || '';

  showModal('activityModal', 'activityTitle');
}

export function previewActivityOverlap() {
  const trip = getActiveTrip();
  const warnEl = document.getElementById('activityOverlapWarning');
  if (!trip || !warnEl) return;

  const id = document.getElementById('activityId').value || null;
  const candidate = {
    date: document.getElementById('activityDate').value,
    startTime: document.getElementById('activityStartTime').value,
    endTime: document.getElementById('activityEndTime').value,
  };

  if (!candidate.date || !candidate.startTime || !candidate.endTime) {
    warnEl.classList.add('hidden');
    return;
  }

  const overlaps = findOverlappingActivities(trip.activities, candidate, id);
  if (overlaps.length) {
    const names = overlaps.map((a) => `"${a.title}" (${a.startTime}–${a.endTime})`).join(', ');
    warnEl.textContent = `Time conflict detected with ${names}. You can still save, or adjust the time.`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.classList.add('hidden');
  }
}

export function handleActivityFormSubmit() {
  const trip = getActiveTrip();
  if (!trip) return false;

  const id = document.getElementById('activityId').value;
  const errEl = document.getElementById('activityFormError');

  const data = {
    title: document.getElementById('activityTitle').value.trim(),
    date: document.getElementById('activityDate').value,
    category: document.getElementById('activityCategory').value,
    startTime: document.getElementById('activityStartTime').value,
    endTime: document.getElementById('activityEndTime').value,
    location: document.getElementById('activityLocation').value.trim(),
    cost: Number(document.getElementById('activityCost').value) || 0,
    notes: document.getElementById('activityNotes').value.trim(),
  };

  let error = validateActivityForm(data);
  if (!error && (data.date < trip.startDate || data.date > trip.endDate)) {
    error = `Choose a date from ${formatDate(trip.startDate)} to ${formatDate(trip.endDate)}.`;
  }
  if (error) {
    errEl.textContent = error;
    errEl.classList.remove('hidden');
    return false;
  }
  errEl.classList.add('hidden');

  const overlaps = findOverlappingActivities(trip.activities, data, id || null);

  if (id) {
    const idx = trip.activities.findIndex((a) => a.id === id);
    if (idx !== -1) {
      trip.activities[idx] = { ...trip.activities[idx], ...data };
      showToast(`Updated "${data.title}"`, overlaps.length ? 'warning' : 'success');
    }
  } else {
    trip.activities.push({ id: generateId('act'), ...data });
    showToast(
      overlaps.length ? `Added "${data.title}" (time overlap flagged)` : `Added "${data.title}"`,
      overlaps.length ? 'warning' : 'success'
    );
  }

  savePersistedData(state);
  closeModal();
  notify('itinerary');
  return true;
}

export function deleteActivity(activityId) {
  const trip = getActiveTrip();
  if (!trip) return;
  const idx = trip.activities.findIndex((a) => a.id === activityId);
  if (idx === -1) return;
  const [removed] = trip.activities.splice(idx, 1);
  savePersistedData(state);
  notify('itinerary');
  showToast(`Deleted "${removed.title}"`, 'info');
}

export function renderItineraryView() {
  const container = document.getElementById('itineraryContainer');
  const label = document.getElementById('itineraryTripLabel');
  const filterDateEl = document.getElementById('filterDate');
  const statsEl = document.getElementById('itineraryStats');
  const alertEl = document.getElementById('overlapAlertContainer');
  if (!container) return;

  const trip = getActiveTrip();
  if (!trip) {
    if (label) label.textContent = 'Create a trip to start building your day-wise itinerary.';
    filterDateEl.innerHTML = '<option value="all">All Dates</option>';
    if (statsEl) statsEl.innerHTML = '';
    if (alertEl) alertEl.innerHTML = '';
    renderEmptyState(
      container,
      'No active trip selected',
      'Create a new trip or open one from Saved Trips to add activities.',
      '<button type="button" class="btn btn-primary btn-sm" id="itineraryCreateTripBtn">+ Create Trip</button>'
    );
    return;
  }

  if (label) {
    label.textContent = `${trip.name} · ${formatDate(trip.startDate, { month: 'short', day: 'numeric' })} – ${formatDate(trip.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  // Populate date filter dropdown
  const uniqueDates = [...new Set(trip.activities.map((a) => a.date))].sort();
  const prevDate = state.filters.date;
  filterDateEl.innerHTML =
    '<option value="all">All Dates</option>' +
    uniqueDates.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(formatDate(d, { weekday: 'short', month: 'short', day: 'numeric' }))}</option>`).join('');
  filterDateEl.value = uniqueDates.includes(prevDate) ? prevDate : 'all';
  state.filters.date = filterDateEl.value;

  // Apply filters
  const filtered = trip.activities.filter((a) => {
    if (state.filters.date !== 'all' && a.date !== state.filters.date) return false;
    if (state.filters.category !== 'all' && a.category !== state.filters.category) return false;
    return true;
  });

  const totalCost = filtered.reduce((sum, a) => sum + (Number(a.cost) || 0), 0);
  if (statsEl) {
    statsEl.innerHTML = `<span>${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'}</span><span>Total: ${escapeHtml(formatCurrency(totalCost, trip.currency))}</span>`;
  }

  // Detect overlaps across the active trip
  const { overlappingIds, conflicts } = detectAllOverlaps(trip.activities);
  if (alertEl) {
    if (conflicts.length) {
      alertEl.innerHTML = `
        <div class="form-warning" role="alert">
          <strong>Schedule conflict detected (${conflicts.length}):</strong>
          ${conflicts
            .map(
              (c) =>
                `${escapeHtml(formatDate(c.date, { month: 'short', day: 'numeric' }))}: "${escapeHtml(c.a.title)}" (${c.a.startTime}–${c.a.endTime}) overlaps with "${escapeHtml(c.b.title)}" (${c.b.startTime}–${c.b.endTime})`
            )
            .join(' · ')}
        </div>
      `;
    } else {
      alertEl.innerHTML = '';
    }
  }

  if (!filtered.length) {
    renderEmptyState(
      container,
      'No activities have been added for this selection',
      'Click "+ Add Activity" to start planning your schedule.'
    );
    return;
  }

  // Group by date & sort by start time
  const groups = {};
  for (const act of filtered) {
    if (!groups[act.date]) groups[act.date] = [];
    groups[act.date].push(act);
  }

  container.innerHTML = Object.keys(groups)
    .sort()
    .map((date) => {
      const items = groups[date].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
      const dayTotal = items.reduce((s, a) => s + (Number(a.cost) || 0), 0);

      return `
        <article class="card">
          <div class="day-group-header">
            <span>${escapeHtml(formatDate(date))}</span>
            <span class="text-muted">Day total: <strong style="color:var(--text);">${escapeHtml(formatCurrency(dayTotal, trip.currency))}</strong></span>
          </div>
          <div class="activity-list">
            ${items
              .map(
                (act) => `
              <div class="activity-card ${overlappingIds.has(act.id) ? 'has-overlap' : ''}">
                <div class="activity-time">${escapeHtml(act.startTime)} – ${escapeHtml(act.endTime)}</div>
                <div>
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;">
                    <strong>${escapeHtml(act.title)}</strong>
                    <span class="badge">${escapeHtml(act.category)}</span>
                    ${overlappingIds.has(act.id) ? '<span class="badge badge-warn">Overlap</span>' : ''}
                  </div>
                  <div class="text-muted" style="font-size:0.84rem;margin-top:2px;">
                    📍 ${escapeHtml(act.location)} · ${escapeHtml(formatCurrency(act.cost, trip.currency))}
                  </div>
                  ${act.notes ? `<p class="text-muted" style="font-size:0.8rem;margin-top:3px;">${escapeHtml(act.notes)}</p>` : ''}
                </div>
                <div class="card-actions" style="margin-top:0;padding-top:0;">
                  <button type="button" class="btn btn-secondary btn-sm" data-edit-activity="${escapeHtml(act.id)}">Edit</button>
                  <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-del-activity="${escapeHtml(act.id)}">Delete</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderUpcomingItinerary() {
  const container = document.getElementById('upcomingItineraryContainer');
  if (!container) return;

  const trip = getActiveTrip();
  document.getElementById('upcomingTripName').textContent = trip?.name || '';
  if (!trip || !trip.activities.length) {
    renderEmptyState(
      container,
      'No upcoming activities',
      'Add activities to your active trip to see your next stops here.'
    );
    return;
  }

  const upcoming = [...trip.activities]
    .sort((a, b) => (a.date === b.date ? timeToMinutes(a.startTime) - timeToMinutes(b.startTime) : a.date.localeCompare(b.date)))
    .slice(0, 4);

  container.innerHTML = upcoming
    .map(
      (act) => `
      <div class="category-row" style="align-items:center;padding:0.55rem 0;">
        <div>
          <strong>${escapeHtml(act.title)}</strong>
          <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(formatDate(act.date, { month: 'short', day: 'numeric' }))} · ${escapeHtml(act.startTime)} · ${escapeHtml(act.location)}</div>
        </div>
        <span class="badge">${escapeHtml(formatCurrency(act.cost, trip.currency))}</span>
      </div>
    `
    )
    .join('');
}
