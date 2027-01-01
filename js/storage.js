import { exampleTrip, currencies } from './utils.js';
import { validTrip, validCity } from './validation.js';

const storageKey = 'tripwise.v1';

function initialData(withExample) {
  const trips = withExample ? [exampleTrip()] : [];
  return {
    trips,
    activeId: trips[0]?.id || null,
    favourites: [],
    theme: 'light',
    unit: 'C',
    home: 'INR',
  };
}

function restoreData(raw) {
  if (raw === null) return initialData(true);
  const db = JSON.parse(raw);
  if (
    !db ||
    !Array.isArray(db.trips) ||
    !db.trips.every(validTrip) ||
    !Array.isArray(db.favourites) ||
    !db.favourites.every(validCity) ||
    new Set(db.trips.map((t) => t.id)).size !== db.trips.length
  )
    throw new Error('Invalid saved trip data');
  if (!db.trips.some((t) => t.id === db.activeId)) db.activeId = db.trips[0]?.id || null;
  if (!currencies.includes(db.home)) db.home = 'INR';
  if (db.unit !== 'F') db.unit = 'C';
  if (db.theme !== 'dark') db.theme = 'light';
  return db;
}

// The previous GitHub Pages site used a single destination and had no payment flag.
// Keep its original JSON intact, including records that need manual repair.
const previousKey = 'tripwise_app_data_v1';
function legacyBackupAvailable() {
  try {
    return localStorage.getItem(previousKey) !== null;
  } catch {
    return false;
  }
}
function previousBackup() {
  const raw = localStorage.getItem(previousKey);
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}
function oldCity(c) {
  if (!c) return null;
  return {
    name: c.name,
    country: c.country,
    code: c.countryCode,
    region: c.region || '',
    lat: c.latitude,
    lon: c.longitude,
    zone: c.timezone,
    population: c.population,
  };
}
function migrateTrips(saved) {
  const db = initialData(false);
  if (!Array.isArray(saved?.trips)) throw new Error('Unknown trip format');
  let skipped = 0;
  for (const old of saved.trips) {
    if (!old || !Array.isArray(old.activities)) {
      skipped++;
      continue;
    }
    const trip = {
      id: old.id,
      name: old.name,
      start: old.startDate,
      end: old.endDate,
      budget: old.budget,
      currency: old.currency,
      created: old.createdAt || '',
      places: [oldCity(old.destination)],
      notes: old.notes || '',
      items: [],
    };
    if (!validTrip(trip) || db.trips.some((t) => t.id === trip.id)) {
      skipped++;
      continue;
    }
    for (const a of old.activities) {
      if (!a) {
        skipped++;
        continue;
      }
      const item = {
        id: a.id,
        name: a.title,
        date: a.date,
        start: a.startTime,
        end: a.endTime,
        category: a.category,
        cost: a.cost,
        location: a.location,
        notes: a.notes || '',
        stop: 0,
        paid: false,
      };
      if (validTrip({ ...trip, items: [item] }) && !trip.items.some((i) => i.id === item.id))
        trip.items.push(item);
      else skipped++;
    }
    db.trips.push(trip);
  }
  db.favourites = Array.isArray(saved.favourites) ? saved.favourites.map(oldCity).filter(validCity) : [];
  db.activeId = db.trips.find((t) => t.id === saved.activeTripId)?.id || db.trips[0]?.id || null;
  if (saved.theme === 'dark') db.theme = 'dark';
  if (currencies.includes(saved.defaultCurrency)) db.home = saved.defaultCurrency;
  return {
    db,
    storageWarning: skipped
      ? 'Some records need review. Download the previous backup in Settings.'
      : db.trips.length
        ? 'Trips restored. Previous costs are marked as planned.'
        : '',
  };
}
function loadTrips() {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
    if (raw === null && legacyBackupAvailable()) return migrateTrips(previousBackup());
    return { db: restoreData(raw), storageWarning: '' };
  } catch {
    if (raw) {
      try {
        localStorage.setItem(storageKey + '.recovery', raw);
        const saved = JSON.parse(raw);
        if (Array.isArray(saved?.trips)) {
          const trips = saved.trips.filter(validTrip);
          const favourites = Array.isArray(saved.favourites) ? saved.favourites.filter(validCity) : [];
          const db = restoreData(JSON.stringify({ ...saved, trips, favourites }));
          return { db, storageWarning: 'Some saved data was damaged. Restored valid trips.' };
        }
      } catch {
        /* A full store may prevent a recovery copy. */
      }
    }
    return {
      db: initialData(false),
      storageWarning: 'Could not read saved trips. Starting with an empty planner.',
      unreadable: true,
    };
  }
}

export {
  previousBackup,
  storageKey,
  loadTrips,
  legacyBackupAvailable,
  restoreData,
  migrateTrips,
  initialData,
};
