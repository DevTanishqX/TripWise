// TripWise — Main Application Entry Point
import { state, subscribe, getActiveTrip, resetState, notify } from './state.js';
import { loadPersistedData, savePersistedData, clearPersistedData } from './storage.js';
import { showToast, setGlobalLoading, closeModal } from './ui/states.js';
import {
  runCitySearch,
  debouncedDropdownSearch,
  debouncedTripSearch,
  retrySearch,
  clearSearchDropdown,
  findCityById,
  isFavourite,
  renderFavourites,
} from './features/search.js';
import { loadWeatherForDestination, renderWeatherSection } from './features/weather.js';
import {
  populateCurrencySelects,
  runCurrencyConversion,
  setDestinationCurrency,
  clearConversion,
  renderCurrencyResult,
  swapCurrencies,
} from './features/currency.js';
import { runComparison, renderCompareInitial } from './features/compare.js';
import {
  openTripModal,
  setTripDestination,
  handleTripFormSubmit,
  duplicateTrip,
  deleteTrip,
  renderSavedTrips,
} from './features/trips.js';
import {
  openActivityModal,
  previewActivityOverlap,
  handleActivityFormSubmit,
  deleteActivity,
  renderItineraryView,
  renderUpcomingItinerary,
} from './features/itinerary.js';
import { renderBudgetSummary } from './features/budget.js';

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  savePersistedData(state);
  showToast(`Switched to ${state.theme} mode`, 'info');
}

function switchView(viewName) {
  state.currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.dataset.view === viewName);
  });
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('active', el.dataset.nav === viewName);
  });
  closeMobileSidebar();
}

function closeMobileSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebarBackdrop')?.classList.add('hidden');
  document.getElementById('mobileMenuBtn')?.setAttribute('aria-expanded', 'false');
}

function updateHeaderDestination() {
  const badge = document.getElementById('activeDestinationBadge');
  const nameEl = document.getElementById('activeDestinationName');
  const titleEl = document.getElementById('dashboardTitle');
  const subtitleEl = document.getElementById('dashboardSubtitle');
  const favBtn = document.getElementById('dashboardFavBtn');
  const dest = state.selectedDestination;
  const trip = getActiveTrip();
  const canAdd = trip && (!dest || trip.destination?.id === dest.id);
  document.querySelector('#dashboardNewActivityBtn span').textContent = canAdd ? '+ Add Activity' : '+ New Trip';
  document.getElementById('editBudgetBtn').textContent = trip ? 'Edit Trip' : 'New Trip';

  if (!dest) {
    badge?.classList.add('hidden');
    if (titleEl) titleEl.textContent = 'TripWise Dashboard';
    if (subtitleEl) subtitleEl.textContent = 'Search for a city to inspect live weather, timezone, currency rates, and plan your trip.';
    if (favBtn) {
      favBtn.disabled = true;
      favBtn.querySelector('span').textContent = 'Save Favourite';
    }
    return;
  }

  badge?.classList.remove('hidden');
  if (nameEl) nameEl.textContent = `${dest.name}, ${dest.countryCode || dest.country}`;
  if (titleEl) titleEl.textContent = `${dest.name}, ${dest.country}`;
  if (subtitleEl) subtitleEl.textContent = `Local time, current weather and a seven-day forecast for ${dest.name}.`;
  if (favBtn) {
    favBtn.disabled = false;
    favBtn.querySelector('span').textContent = isFavourite(dest.id) ? '★ Favourited' : '☆ Save Favourite';
  }
}

function selectDestination(city, showDashboard = true) {
  state.selectedDestination = city;
  clearSearchDropdown();
  document.getElementById('headerSearchInput').value = '';
  updateHeaderDestination();
  if (showDashboard) switchView('dashboard');

  // The two cards load independently and each handles its own retry.
  loadWeatherForDestination(city);
  setDestinationCurrency(city, getActiveTrip());
}

function syncActiveTrip() {
  state.filters = { date: 'all', category: 'all' };
  document.getElementById('filterCategory').value = 'all';
  const trip = getActiveTrip();
  selectDestination(trip?.destination || null, false);
}

function toggleFavourite(city) {
  if (!city) return;
  const idx = state.favourites.findIndex((f) => f.id === String(city.id));
  if (idx !== -1) {
    state.favourites.splice(idx, 1);
    showToast(`Removed ${city.name} from favourites`, 'info');
  } else {
    state.favourites.unshift(city);
    showToast(`Saved ${city.name} to favourites`, 'success');
  }
  savePersistedData(state);
  updateHeaderDestination();
  renderFavourites();
}

function renderAll() {
  updateHeaderDestination();
  renderWeatherSection();
  renderCurrencyResult();
  renderBudgetSummary();
  renderUpcomingItinerary();
  renderSavedTrips();
  renderItineraryView();
  renderFavourites();
  renderCompareInitial();
}

function bindEvents() {
  // Navigation & mobile sidebar
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search-wrap')) clearSearchDropdown();
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      switchView(navBtn.dataset.nav);
      return;
    }

    const closeModalBtn = e.target.closest('[data-close-modal]');
    if (closeModalBtn) {
      clearSearchDropdown('trip');
      closeModal();
      return;
    }

    // Retry handlers
    const retryBtn = e.target.closest('[data-retry]');
    if (retryBtn) {
      const target = retryBtn.dataset.retry;
      if (target === 'weather' && state.selectedDestination) loadWeatherForDestination(state.selectedDestination);
      if (target === 'currency') runCurrencyConversion();
      if (target === 'search') retrySearch(retryBtn);
      if (target === 'compare') {
        runComparison(
          document.getElementById('compareCityA').value,
          document.getElementById('compareCityB').value
        );
      }
      return;
    }

    // Select city from search results or favourites
    const cityBtn = e.target.closest('[data-select-city]');
    if (cityBtn) {
      const city = findCityById(cityBtn.dataset.selectCity);
      if (!city) return;
      if (cityBtn.closest('#tripSearchResults')) {
        setTripDestination(city);
        document.getElementById('tripDestination').focus();
      } else {
        selectDestination(city);
      }
      return;
    }

    // Toggle favourite from search page
    const favToggle = e.target.closest('[data-toggle-fav-id]');
    if (favToggle) {
      const city = findCityById(favToggle.dataset.toggleFavId);
      toggleFavourite(city);
      return;
    }

    // Remove favourite
    const remFav = e.target.closest('[data-remove-fav]');
    if (remFav) {
      const city = findCityById(remFav.dataset.removeFav);
      if (city) toggleFavourite(city);
      return;
    }

    // Trip actions
    const openTripBtn = e.target.closest('[data-open-trip]');
    if (openTripBtn) {
      state.activeTripId = openTripBtn.dataset.openTrip;
      savePersistedData(state);
      const trip = getActiveTrip();
      notify('activeTrip');
      switchView('dashboard');
      showToast(`Opened "${trip?.name}"`, 'success');
      return;
    }

    const editTripBtn = e.target.closest('[data-edit-trip]');
    if (editTripBtn) {
      const trip = state.trips.find((t) => t.id === editTripBtn.dataset.editTrip);
      if (trip) openTripModal(trip);
      return;
    }

    const dupTripBtn = e.target.closest('[data-dup-trip]');
    if (dupTripBtn) {
      duplicateTrip(dupTripBtn.dataset.dupTrip);
      return;
    }

    const delTripBtn = e.target.closest('[data-del-trip]');
    if (delTripBtn) {
      if (confirm('Delete this trip and all its itinerary activities?')) {
        deleteTrip(delTripBtn.dataset.delTrip);
      }
      return;
    }

    // Activity actions
    const editActBtn = e.target.closest('[data-edit-activity]');
    if (editActBtn) {
      const trip = getActiveTrip();
      const act = trip?.activities.find((a) => a.id === editActBtn.dataset.editActivity);
      if (act) openActivityModal(act);
      return;
    }

    const delActBtn = e.target.closest('[data-del-activity]');
    if (delActBtn) {
      deleteActivity(delActBtn.dataset.delActivity);
      return;
    }

    if (e.target.closest('#emptyCreateTripBtn') || e.target.closest('#itineraryCreateTripBtn')) {
      openTripModal();
      return;
    }
  });

  // Mobile menu toggle
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    const isOpen = sidebar.classList.toggle('open');
    document.getElementById('sidebarBackdrop')?.classList.toggle('hidden', !isOpen);
    document.getElementById('mobileMenuBtn')?.setAttribute('aria-expanded', String(isOpen));
  });
  document.getElementById('sidebarBackdrop')?.addEventListener('click', closeMobileSidebar);

  // Header search (debounced + submit)
  document.getElementById('headerSearchInput')?.addEventListener('input', (e) => {
    clearSearchDropdown();
    if (e.target.value.trim().length >= 2) debouncedDropdownSearch(e.target.value);
  });
  document.getElementById('headerSearchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('headerSearchInput').value;
    document.getElementById('pageSearchInput').value = q;
    switchView('search');
    clearSearchDropdown();
    runCitySearch(q, 'page');
  });

  // Search page form
  document.getElementById('pageSearchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runCitySearch(document.getElementById('pageSearchInput').value, 'page');
  });

  // Theme toggles
  document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);
  document.getElementById('settingsThemeBtn')?.addEventListener('click', toggleTheme);

  // Refresh remote data
  const refreshAll = () => {
    if (state.selectedDestination) loadWeatherForDestination(state.selectedDestination);
    if (state.currency.result) runCurrencyConversion({ silent: true });
    showToast('Refreshing live data...', 'info');
  };
  document.getElementById('refreshDataBtn')?.addEventListener('click', refreshAll);
  document.getElementById('weatherRefreshBtn')?.addEventListener('click', () => {
    if (state.selectedDestination) loadWeatherForDestination(state.selectedDestination);
  });

  // Dashboard buttons
  document.getElementById('dashboardFavBtn')?.addEventListener('click', () => {
    if (state.selectedDestination) toggleFavourite(state.selectedDestination);
  });
  document.getElementById('dashboardNewActivityBtn').addEventListener('click', () => {
    const trip = getActiveTrip();
    const city = state.selectedDestination;
    if (!trip || (city && city.id !== trip.destination?.id)) openTripModal();
    else openActivityModal();
  });
  document.getElementById('editBudgetBtn')?.addEventListener('click', () => openTripModal(getActiveTrip()));

  // Currency form
  document.getElementById('currencyForm').addEventListener('input', () => clearConversion());
  document.getElementById('currencyForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runCurrencyConversion();
  });
  document.getElementById('currencySwapBtn')?.addEventListener('click', swapCurrencies);

  // Compare form
  document.getElementById('compareForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runComparison(
      document.getElementById('compareCityA').value,
      document.getElementById('compareCityB').value
    );
  });

  // Trip buttons & form
  const cityInput = document.getElementById('tripDestination');
  cityInput.addEventListener('input', () => {
    state.tripDestination = null;
    clearSearchDropdown('trip');
    document.getElementById('tripDestinationHint').textContent = 'Type at least two letters, then choose a city.';
    if (cityInput.value.trim().length >= 2) debouncedTripSearch(cityInput.value);
  });
  cityInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || state.tripDestination) return;
    e.preventDefault();
    debouncedTripSearch.cancel();
    runCitySearch(cityInput.value, 'trip');
  });
  document.getElementById('newTripSidebarBtn').addEventListener('click', () => {
    closeMobileSidebar();
    openTripModal();
  });
  document.getElementById('createTripBtn')?.addEventListener('click', () => openTripModal());
  document.getElementById('tripForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleTripFormSubmit();
  });

  // Activity buttons & form
  document.getElementById('addActivityBtn')?.addEventListener('click', () => openActivityModal());
  document.getElementById('activityForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleActivityFormSubmit();
  });
  ['activityDate', 'activityStartTime', 'activityEndTime'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', previewActivityOverlap);
  });

  // Itinerary filters & print
  document.getElementById('filterDate')?.addEventListener('change', (e) => {
    state.filters.date = e.target.value;
    renderItineraryView();
  });
  document.getElementById('filterCategory')?.addEventListener('change', (e) => {
    state.filters.category = e.target.value;
    renderItineraryView();
  });
  document.getElementById('printItineraryBtn')?.addEventListener('click', () => window.print());

  // Settings
  document.getElementById('defaultBaseCurrency')?.addEventListener('change', (e) => {
    state.defaultCurrency = e.target.value;
    setDestinationCurrency(state.selectedDestination, getActiveTrip());
    savePersistedData(state);
    showToast(`Default currency set to ${state.defaultCurrency}`, 'success');
  });

  document.getElementById('exportDataBtn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ trips: state.trips, favourites: state.favourites }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tripwise-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported TripWise data as JSON', 'success');
  });

  document.getElementById('clearDataBtn')?.addEventListener('click', () => {
    if (confirm('Reset all saved trips, favourites, and preferences? This cannot be undone.')) {
      if (!clearPersistedData()) return;
      resetState();
      applyTheme('light');
      populateCurrencySelects();
      syncActiveTrip();
      renderAll();
      showToast('All local data cleared', 'info');
    }
  });

  // Close modals on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      clearSearchDropdown('trip');
      closeModal();
      clearSearchDropdown();
      closeMobileSidebar();
    }
  });
}

// Reactive state listener
subscribe((_, slice) => {
  const anyLoading = state.loading.search || state.loading.weather || state.loading.currency;
  setGlobalLoading(anyLoading);

  if (slice === 'weather') renderWeatherSection();
  if (slice === 'activeTrip') syncActiveTrip();
  if (slice === 'trips' || slice === 'itinerary' || slice === 'activeTrip') {
    renderSavedTrips();
    renderItineraryView();
    renderUpcomingItinerary();
    renderBudgetSummary();
  }
});

// Initialize app
function init() {
  const persisted = loadPersistedData();
  state.trips = persisted.trips;
  state.activeTripId = persisted.activeTripId || persisted.trips[0]?.id || null;
  state.favourites = persisted.favourites;
  state.defaultCurrency = persisted.defaultCurrency;
  state.currency.from = persisted.defaultCurrency;
  if (state.currency.from === 'EUR') state.currency.to = 'USD';

  document.querySelectorAll('[data-credit]').forEach((element) => {
    const location = '<a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>';
    const source = '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>';
    const license = '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
    element.innerHTML = element.dataset.credit === 'weather'
      ? `Weather by ${source} · Locations by ${location} · ${license} · Values rounded`
      : `Locations by ${location} via ${source} · ${license} · Coordinates rounded`;
  });

  applyTheme(persisted.theme);
  populateCurrencySelects();
  bindEvents();
  renderAll();

  if (persisted.corrupted) {
    showToast('Recovered from invalid saved data.', 'warning');
  }

  // Restore active trip's destination on load if available
  const activeTrip = getActiveTrip();
  if (activeTrip?.destination) {
    selectDestination(activeTrip.destination);
  }
}

init();
