import { addDays, categories, currencies } from './utils.js';

function validDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    addDays(value, 0) === value &&
    value >= '1000-01-01' &&
    value <= '9999-12-31'
  );
}
function validTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
function validCost(n) {
  return Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER / 100;
}

function overlap(items, candidate) {
  // Endpoints can touch. Editing a card must never make it clash with itself.
  return items.find(
    (item) =>
      item.id !== candidate.id &&
      item.date === candidate.date &&
      candidate.start < item.end &&
      candidate.end > item.start
  );
}

function validateActivity(trip, item, checkTimeClash = true) {
  if (!item.name.trim()) return 'Enter an activity name.';
  if (!item.location.trim()) return 'Enter a location.';
  if (!validDate(item.date) || item.date < trip.start || item.date > trip.end)
    return 'Pick a day within this trip.';
  if (!validTime(item.start) || !validTime(item.end) || item.start >= item.end)
    return 'Choose an end time after the start time.';
  if (!validCost(item.cost)) return 'Enter a valid cost of zero or more.';
  if (!Object.hasOwn(categories, item.category)) return 'Choose a category.';
  if (!trip.places[item.stop]) return 'Choose a destination for the activity.';
  const conflict = checkTimeClash && overlap(trip.items, item);
  if (conflict)
    return `This overlaps with “${conflict.name}” (${conflict.start}–${conflict.end}). Pick another time.`;
  return '';
}

function validCity(c) {
  if (!c || !['name', 'region', 'country', 'code', 'zone'].every((k) => typeof c[k] === 'string'))
    return false;
  if (
    !c.name ||
    !Number.isFinite(c.lat) ||
    !Number.isFinite(c.lon) ||
    Math.abs(c.lat) > 90 ||
    Math.abs(c.lon) > 180
  )
    return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: c.zone });
    return true;
  } catch {
    return false;
  }
}
function validTrip(t) {
  if (
    !t ||
    !t.name ||
    typeof t.name !== 'string' ||
    !/^[\w-]+$/.test(t.id) ||
    typeof t.id !== 'string' ||
    !currencies.includes(t.currency) ||
    !validCost(t.budget) ||
    t.budget === 0 ||
    !validDate(t.start) ||
    !validDate(t.end) ||
    t.end < t.start ||
    typeof t.notes !== 'string' ||
    typeof t.created !== 'string' ||
    !Array.isArray(t.places) ||
    !t.places.length ||
    !t.places.every(validCity) ||
    !Array.isArray(t.items)
  )
    return false;
  return (
    t.items.every(
      (i) =>
        i &&
        typeof i.id === 'string' &&
        /^[\w-]+$/.test(i.id) &&
        typeof i.name === 'string' &&
        typeof i.notes === 'string' &&
        typeof i.location === 'string' &&
        Number.isInteger(i.stop) &&
        !validateActivity(t, i, false)
    ) && new Set(t.items.map((i) => i.id)).size === t.items.length
  );
}

export { validCity, validDate, validCost, overlap, validateActivity, validTrip };
