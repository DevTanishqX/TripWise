import { loadTrips } from './storage.js';
import { cities, cityKey } from './utils.js';

// Saved trips are separate from temporary views and requests.
const { db, storageWarning, unreadable } = loadTrips();
const state = {
  db,
  page: 'dashboard',
  preview: null,
  modalOpen: false,
  pendingRequests: 0,
  stop: 0,
  day: '',
  category: '',
  sort: 'time',
  forecast: 0,
  weather: null,
  weatherError: false,
  fx: {},
  searches: {},
  compare: [{ city: cities[0] }, { city: cities[1] }],
  draftStops: [],
};
function activeTrip() {
  if (state.preview) return null;
  return state.db.trips.find((t) => t.id === state.db.activeId);
}
function place() {
  return state.preview || activeTrip()?.places[state.stop];
}
function isFavourite(city) {
  return state.db.favourites.some((c) => cityKey(c) === cityKey(city));
}

function resetView() {
  state.stop = 0;
  state.day = activeTrip()?.start || '';
  state.category = '';
  state.sort = 'time';
  state.forecast = 0;
}

export { state, db, resetView, place, activeTrip, isFavourite, unreadable, storageWarning };
