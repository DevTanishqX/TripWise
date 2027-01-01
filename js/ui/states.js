import { icons } from '../icons.js';
import { state } from '../state.js';

// Small rendering helpers shared by the dashboard, forms and saved trips.
const $ = (selector) => document.querySelector(selector);
const escapeChars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => escapeChars[char]);
}
function icon(name, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
function button(action, label, symbol, extra = '', style = 'icon-btn') {
  return `<button type="button" class="${style}" data-action="${action}" title="${esc(label)}"
    aria-label="${esc(label)}" ${extra}>${icon(symbol)}</button>`;
}
function options(values, selected) {
  return values
    .map((value) => `<option ${value === selected ? 'selected' : ''}>${esc(value)}</option>`)
    .join('');
}
function money(n, code) {
  return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: code,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}
function shortDate(iso, format = { day: 'numeric', month: 'short' }) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { ...format, timeZone: 'UTC' });
}
function tripDates(t) {
  const startYear = t.start.slice(0, 4);
  const endYear = t.end.slice(0, 4);
  let first = shortDate(t.start);
  if (startYear !== endYear) first += ' ' + startYear;
  if (t.start.slice(0, 7) === t.end.slice(0, 7)) first = Number(t.start.slice(-2));
  return (t.start === t.end ? '' : first + ' – ') + shortDate(t.end) + ' ' + endYear;
}
function localTime(zone) {
  return new Date().toLocaleTimeString('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' });
}
function clock(zone) {
  return `<time data-zone="${esc(zone)}">${localTime(zone)}</time>`;
}
function hour(time) {
  if (!time) return '—';
  const [h, m] = time.split(':');
  return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM');
}
function temperature(c) {
  if (!Number.isFinite(c)) return '—';
  const n = state.db.unit === 'F' ? c * 1.8 + 32 : c;
  return Math.round(n) + '°';
}

// Each scene is clipped from the same local sheet. Other cities get a plane window view.
function cover(city) {
  const name = city.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (city.code === 'JP' && name === 'kyoto') return '<img class="cover" alt="" src="assets/kyoto.webp">';
  const scenes = {
    parisFR: 0,
    londonGB: 1,
    ubudID: 2,
    baliID: 2,
    denpasarID: 2,
    dubaiAE: 3,
    tokyoJP: 4,
    'new yorkUS': 5,
    'new york cityUS': 5,
    agraIN: 6,
  };
  const index = scenes[name + city.code] ?? 7;
  const x = (index % 2) * 768 + 2,
    y = Math.floor(index / 2) * 256 + 2;
  return `<svg class="cover" viewBox="${x} ${y} 764 252" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image width="1536" height="1024" href="assets/cities.webp"/></svg>`;
}

function searchBox(id, placeholder = 'Search destinations', hint = false) {
  return `<div class="searchbox" data-searchbox="${id}">
    ${icon('Search', 19)}
    <input type="search" aria-label="${esc(placeholder)}" id="${id}" data-search="${id}" autocomplete="off"
      placeholder="${esc(placeholder)}" aria-controls="${id}-list" aria-expanded="false" maxlength="100">
    ${hint ? '<kbd>/</kbd>' : ''}
    <div class="result-list" id="${id}-list" aria-live="polite" hidden></div>
  </div>`;
}

function loading(label) {
  return `<div class="loading" role="status"><span class="spinner"></span>${esc(label)}</div>`;
}
function failed(message, action, extra = '') {
  return `<div class="failure" role="status">${icon('CircleAlert', 18)}<span>${esc(message)}</span>
    <button type="button" class="text-btn" data-action="${action}" ${extra}>Retry</button></div>`;
}

function heading(title, subtitle, action = '') {
  return `<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${action}</div>`;
}
function empty(title, text, action = '') {
  return `<div class="empty"><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}
function newButton(label = 'New trip') {
  return `<button data-action="new" class="primary">${icon('Plus', 18)} ${label}</button>`;
}
function noTrip() {
  return `<section class="card">${empty('Start planning a trip', 'Set your travel dates and budget to add activities.', newButton())}</section>`;
}

export {
  $,
  icon,
  localTime,
  esc,
  button,
  searchBox,
  options,
  money,
  shortDate,
  hour,
  temperature,
  noTrip,
  heading,
  empty,
  loading,
  failed,
  cover,
  tripDates,
  clock,
  newButton,
};
