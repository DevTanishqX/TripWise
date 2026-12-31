// Safe LocalStorage Persistence Layer
const STORAGE_KEY = 'tripwise_app_data_v1';

const DEFAULT_PERSISTED = {
  trips: [],
  activeTripId: null,
  favourites: [],
  theme: 'light',
  defaultCurrency: 'INR',
};

export function loadPersistedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PERSISTED, corrupted: false };

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid storage shape');
    }

    return {
      trips: Array.isArray(parsed.trips) ? parsed.trips.filter(isValidTrip) : [],
      activeTripId: typeof parsed.activeTripId === 'string' ? parsed.activeTripId : null,
      favourites: Array.isArray(parsed.favourites) ? parsed.favourites : [],
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      defaultCurrency: typeof parsed.defaultCurrency === 'string' ? parsed.defaultCurrency : 'INR',
      corrupted: false,
    };
  } catch (err) {
    console.warn('TripWise: Corrupted LocalStorage detected, recovering safely.', err);
    return { ...DEFAULT_PERSISTED, corrupted: true };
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
    console.error('TripWise: Failed to save data to LocalStorage.', err);
    return false;
  }
}

export function clearPersistedData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('TripWise: Failed to clear LocalStorage.', err);
  }
}

function isValidTrip(trip) {
  return (
    trip &&
    typeof trip === 'object' &&
    typeof trip.id === 'string' &&
    typeof trip.name === 'string' &&
    Array.isArray(trip.activities)
  );
}
