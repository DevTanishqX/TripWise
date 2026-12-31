// Safe LocalStorage Persistence Layer
import { CURRENCIES } from './utils.js';
import { showToast } from './ui/states.js';

const STORAGE_KEY = 'tripwise_app_data_v1';

const DEFAULT_PERSISTED = {
  trips: [],
  activeTripId: null,
  favourites: [],
  theme: 'light',
  defaultCurrency: 'INR',
};

function validCity(city) {
  return typeof city?.id === 'string' && typeof city.name === 'string' &&
    typeof city.country === 'string' && typeof city.countryCode === 'string' &&
    Number.isFinite(city.latitude) && Number.isFinite(city.longitude) &&
    typeof city.timezone === 'string';
}

function validDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
}

function validActivity(item) {
  const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
  return typeof item?.id === 'string' && typeof item.title === 'string' &&
    typeof item.location === 'string' && typeof item.category === 'string' &&
    validDate(item.date) && typeof item.startTime === 'string' && typeof item.endTime === 'string' &&
    clock.test(item.startTime) && clock.test(item.endTime) && item.startTime < item.endTime &&
    Number.isFinite(item.cost) && item.cost >= 0;
}

export function loadPersistedData() {
  const defaults = structuredClone(DEFAULT_PERSISTED);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('Invalid saved data');

    // Recover individual records. A bad activity should not take a trip with it.
    const trips = [];
    let corrupted = !Array.isArray(saved.trips) || !Array.isArray(saved.favourites);
    for (const trip of Array.isArray(saved.trips) ? saved.trips : []) {
      if (typeof trip?.id !== 'string' || typeof trip.name !== 'string' ||
          !validDate(trip.startDate) || !validDate(trip.endDate) || trip.endDate < trip.startDate) {
        corrupted = true;
        continue;
      }
      const activities = Array.isArray(trip.activities) ? trip.activities.filter(validActivity) : [];
      if (activities.length !== trip.activities?.length) corrupted = true;
      // Older versions allowed blank budgets and trips without a city. Keep them editable.
      const destination = validCity(trip.destination) ? trip.destination : null;
      const currency = CURRENCIES.includes(trip.currency) ? trip.currency : 'INR';
      const budget = Number.isFinite(trip.budget) && trip.budget >= 0 ? trip.budget : 0;
      if ((!destination && trip.destination) || currency !== trip.currency || budget !== trip.budget) corrupted = true;
      trips.push({ ...trip, activities, destination, currency, budget });
    }

    const favourites = Array.isArray(saved.favourites) ? saved.favourites.filter(validCity) : [];
    if (favourites.length !== saved.favourites?.length) corrupted = true;
    const active = trips.find((trip) => trip.id === saved.activeTripId) || trips[0];
    return {
      trips,
      activeTripId: active?.id || null,
      favourites,
      theme: saved.theme === 'dark' ? 'dark' : 'light',
      defaultCurrency: CURRENCIES.includes(saved.defaultCurrency) ? saved.defaultCurrency : 'INR',
      corrupted,
    };
  } catch {
    return { ...defaults, corrupted: true };
  }
}

export function savePersistedData(state) {
  try {
    const payload = {
      trips: state.trips,
      activeTripId: state.activeTripId,
      favourites: state.favourites,
      theme: state.theme,
      defaultCurrency: state.defaultCurrency,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    showToast('Changes are only in this tab. Export your trips before closing it.', 'error', 7000);
    return false;
  }
}

export function clearPersistedData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (err) {
    showToast('Browser storage could not be cleared.', 'error');
    return false;
  }
}
