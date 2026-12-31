// Central Application State Store
const initialState = {
  currentView: 'dashboard',
  theme: 'light',
  defaultCurrency: 'INR',
  selectedDestination: null,
  openModal: null,
  tripDestination: null,
  weather: null,
  currency: {
    amount: 50000,
    from: 'INR',
    to: 'EUR',
    result: null,
  },
  compare: {
    cityA: null,
    cityB: null,
    loadingA: false,
    loadingB: false,
    errorA: null,
    errorB: null,
  },
  trips: [],
  activeTripId: null,
  favourites: [],
  filters: {
    date: 'all',
    category: 'all',
  },
  loading: {
    search: false,
    weather: false,
    currency: false,
  },
  errors: {
    search: null,
    weather: null,
    currency: null,
  },
};

export const state = structuredClone(initialState);

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(slice = 'all') {
  listeners.forEach((fn) => fn(state, slice));
}

export function getActiveTrip() {
  return state.trips.find((t) => t.id === state.activeTripId) || null;
}

export function setState(patch, slice = 'all') {
  Object.assign(state, patch);
  notify(slice);
}

export function setLoading(key, isLoading) {
  state.loading[key] = isLoading;
  notify('loading');
}

export function setError(key, message) {
  state.errors[key] = message;
  notify(`error:${key}`);
}

export function resetState() {
  const fresh = structuredClone(initialState);
  Object.keys(state).forEach((k) => {
    state[k] = fresh[k];
  });
  notify('all');
}
