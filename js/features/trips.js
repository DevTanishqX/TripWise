import { state } from '../state.js';
import { cover, esc, tripDates, money, button, heading, noTrip } from '../ui/states.js';
import { duration } from '../utils.js';

function savedPage() {
  const cards = state.db.trips
    .map(
      (t) => `<article class="card trip" data-trip="${t.id}">
    <button class="postcard" data-action="open-trip">${cover(t.places[0])}
      <span>${esc(t.places.map((c) => c.name).join(' · '))}</span></button>
    <div class="trip-body"><h2>${esc(t.name)}</h2><p>${tripDates(t)} · ${t.items.length} ${t.items.length === 1 ? 'activity' : 'activities'}</p>
      <div class="between"><strong>${money(t.budget, t.currency)}</strong>
        <small>${t.sample ? 'Sample trip' : duration(t) + (duration(t) === 1 ? ' day' : ' days')}</small></div>
      <div class="trip-actions"><button class="secondary" data-action="open-trip">Open</button>
        ${button('edit-trip', 'Edit trip', 'Pencil')}${button('duplicate', 'Duplicate trip', 'Copy')}
        ${button('export', 'Export trip JSON', 'Download')}${button('delete-trip', 'Delete trip', 'Trash2')}</div>
    </div></article>`
    )
    .join('');
  return (
    heading('Saved trips', 'Trips saved in this browser.') +
    (cards ? `<div class="tile-grid">${cards}</div>` : noTrip())
  );
}

function exportTrips(data, name) {
  const text = JSON.stringify(data, null, 2);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export { exportTrips, savedPage };
