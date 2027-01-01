import { categories } from '../utils.js';
import { button, icon, esc, hour, money } from './states.js';
import { overlap } from '../validation.js';

function activityCard(item, t, editableOrder) {
  const [symbol, colour] = categories[item.category];
  return `<article class="activity" data-id="${item.id}" ${editableOrder ? 'draggable="true"' : ''}>
    ${editableOrder ? `<div class="move">${button('up', 'Move earlier', 'ChevronUp')}${icon('GripVertical', 16)}${button('down', 'Move later', 'ChevronDown')}</div>` : ''}
    <div class="activity-icon" style="--colour:${colour}">${icon(symbol, 21)}</div>
    <button class="activity-main" data-action="activity-info">
      <strong>${esc(item.name)}</strong>
      ${overlap(t.items, item) ? '<small class="negative">Time conflict · edit activity</small>' : ''}
      <span>${hour(item.start)} – ${hour(item.end)} <b>·</b> ${esc(item.location)}${t.places.length > 1 ? ' · ' + esc(t.places[item.stop].name) : ''}</span>
    </button>
    <div class="activity-amount"><strong>${money(item.cost, t.currency)}</strong>
      <button data-action="paid" aria-label="Toggle payment for ${esc(item.name)}" class="${item.paid ? 'positive' : ''}">${item.paid ? 'Paid' : 'Planned'}</button></div>
    ${button('activity-info', 'Activity options for ' + item.name, 'EllipsisVertical')}
  </article>`;
}

export { activityCard };
