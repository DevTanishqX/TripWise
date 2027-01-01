import { duration, daysBetween, addDays, selectItems, total, categories } from '../utils.js';
import { state, activeTrip } from '../state.js';
import {
  shortDate,
  money,
  icon,
  options,
  empty,
  noTrip,
  heading,
  tripDates,
  button,
  esc,
  $,
} from '../ui/states.js';
import { activityCard } from '../ui/activity.js';
import { budgetCard } from './budget.js';

function daySelector(t) {
  const days = duration(t);
  const current = state.day ? daysBetween(t.start, state.day) : 0;
  const first = Math.min(Math.max(0, current - 2), Math.max(days - 6, 0));
  let tabs =
    '<button data-action="day" data-date="" class="' +
    (!state.day ? 'active' : '') +
    '">All days</button>';
  for (let i = first; i < Math.min(days, first + 6); i++) {
    const date = addDays(t.start, i);
    tabs += `<button data-action="day" data-date="${date}" class="${state.day === date ? 'active' : ''}" title="${shortDate(date)}">Day ${i + 1}</button>`;
  }
  return `<div class="tabs">${tabs}</div>`;
}
function itinerary(t, full = false) {
  const items = selectItems(t, state.day, state.category, state.sort);
  const order = state.sort === 'manual' && !state.category;
  const dates = state.day ? [state.day] : [...new Set(items.map((item) => item.date))].sort();
  let groups = '';
  for (const date of dates) {
    const rows = items.filter((item) => item.date === date);
    if (!rows.length) continue;
    const subtotal = total(t.items.filter((i) => i.date === date));
    groups += `<section class="day-group" data-date="${date}">
      <div class="between day-label"><span>${shortDate(date, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        <span>${money(subtotal, t.currency)} for the day</span></div>
      ${rows.map((item) => activityCard(item, t, order)).join('')}
    </section>`;
  }
  return `<section class="card itinerary">
    <div class="card-title"><h2>${full ? 'Activities' : 'Itinerary'} <span class="count">${items.length}</span></h2>
      <button class="text-btn" data-action="add-activity">${icon('Plus', 17)} Add activity</button></div>
    ${daySelector(t)}
    ${
      full
        ? `<div class="filters">
      <label>Date<input type="date" id="date-filter" value="${state.day}" min="${t.start}" max="${t.end}"></label>
      <label>Category<select id="category-filter"><option value="">All categories</option>${options(Object.keys(categories), state.category)}</select></label>
      <label>Sort by<select id="sort-filter"><option value="time">Start time</option>
        <option value="manual" ${state.sort === 'manual' ? 'selected' : ''}>Custom order</option></select></label>
    </div>
    ${state.sort === 'manual' ? `<p class="muted">${order ? 'Drag activities within a day or use the move buttons. Times stay the same.' : 'Choose all categories to reorder your day.'}</p>` : ''}`
        : ''
    }
    ${groups || empty('No activities here', state.category ? 'Try another category.' : 'Add a stop, a meal or a booking to your plan.')}
    ${full ? '' : '<button class="secondary full" data-page="itinerary">View full itinerary</button>'}
  </section>`;
}

function itineraryPage() {
  const t = activeTrip();
  if (!t) return noTrip();
  return (
    heading(
      t.name,
      tripDates(t) + ' · ' + duration(t) + (duration(t) === 1 ? ' day' : ' days'),
      `<div class="row">${button('edit-trip', 'Edit trip', 'Pencil')}${button('print', 'Print itinerary', 'Printer')}${button('export', 'Export trip JSON', 'Download')}</div>`
    ) +
    `<div class="columns"><div>${itinerary(t, true)}</div><div class="stack">
      <section class="card"><h2>Trip details</h2>
        ${t.places
          .map(
            (c, i) => `<button class="stop-link" data-action="stop" data-index="${i}">
          ${icon('MapPin')} ${esc(c.name)}, ${esc(c.country)}</button>`
          )
          .join('')}
        <div class="note">${esc(t.notes) || 'No trip notes yet.'}</div>
        <button data-action="edit-trip" class="secondary full">Edit trip & notes</button>
      </section>${budgetCard(t)}</div></div>`
  );
}

function printItinerary() {
  const t = activeTrip();
  const root = document.createElement('div');
  root.id = 'printout';
  const list = selectItems(t, '', '', state.sort);
  const days = [...new Set(list.map((a) => a.date))].sort();
  root.innerHTML = `<h1>${esc(t.name)}</h1><p>${tripDates(t)} · ${esc(t.places.map((p) => p.name).join(', '))}</p>
    <p>Planned ${money(total(t.items), t.currency)} of ${money(t.budget, t.currency)} · ${t.currency}</p>
    <p>${esc(t.notes)}</p>${days
      .map((day) => {
        const items = list.filter((a) => a.date === day);
        return (
          `<h2>${shortDate(day)} · ${money(total(items), t.currency)}</h2>` +
          items
            .map(
              (a) => `<article>
        <strong>${a.start}–${a.end} · ${esc(a.name)} · ${money(a.cost, t.currency)}</strong>
        <div>${esc(a.location)}, ${esc(t.places[a.stop].name)} · ${esc(a.category)} · ${a.paid ? 'Paid' : 'Planned'}</div>
        <p>${esc(a.notes)}</p></article>`
            )
            .join('')
        );
      })
      .join('')}`;
  $('#printout')?.remove();
  document.body.append(root);
  window.print();
}
window.addEventListener('afterprint', () => $('#printout')?.remove());

export { printItinerary, itinerary, itineraryPage };
