import {
  heading,
  searchBox,
  $,
  loading,
  failed,
  money,
  shortDate,
  cover,
  esc,
  temperature,
} from '../ui/states.js';
import { state } from '../state.js';
import { countryMoney } from '../utils.js';
import { cityFacts } from '../ui/layout.js';
import { sky, forecast } from './weather.js';
import { condition, getWeather, getRate } from '../api.js';

function comparisonPage() {
  return (
    heading(
      'Compare destinations',
      'Check two cities side by side. Exchange rates use your home currency.'
    ) +
    `<div class="comparison">${[0, 1]
      .map(
        (i) => `<section class="card">
      ${searchBox('compare' + i, 'Search city ' + (i + 1))}
      <div id="city-${i}"></div></section>`
      )
      .join('')}</div>`
  );
}
function renderComparison(i) {
  const panel = $('#city-' + i);
  if (!panel) return;
  const { city, weather, rate, weatherError, rateError } = state.compare[i];
  const home = state.db.home;
  const dest = countryMoney[city.code];
  const retry = `data-index="${i}"`;
  let fx = loading('Checking exchange rate…');
  if (!dest) fx = 'Use the budget converter to choose your currency.';
  else if (dest === home) fx = 'Local currency matches your home currency (' + home + ').';
  else if (rateError) fx = failed('Rate unavailable.', 'compare-refresh', retry);
  else if (rate) fx = `100 ${home} = ${money(rate.rate * 100, dest)} ${dest} · ${shortDate(rate.date)}`;
  panel.innerHTML = `<button data-action="compare-open" data-index="${i}" class="postcard">${cover(city)}
    <span>${esc(city.name)}<small>${esc(city.country)}</small></span></button>
    ${cityFacts(city)}<div class="compare-fx">${fx}</div>
    ${
      weather
        ? `<div class="compare-weather">${sky(weather.code, weather.night)}
      <strong>${temperature(weather.temp)}${state.db.unit}</strong>
      <span>${condition(weather.code, weather.night)[0]} · ${weather.days[0].rain ?? '—'}% rain</span></div>
      <div class="comparison-stats">
      <span>Humidity <strong>${weather.humidity ?? '—'}%</strong></span>
      <span>Wind <strong>${weather.wind ?? '—'} km/h</strong></span>
      <span>7-day range <strong>${temperature(Math.min(...weather.days.map((day) => day.low)))} – ${temperature(Math.max(...weather.days.map((day) => day.high)))}${state.db.unit}</strong></span></div>
      ${forecast(weather, true)}`
        : weatherError
          ? failed('Weather unavailable.', 'compare-refresh', retry)
          : loading('Checking weather…')
    }
    <button class="secondary full" data-action="compare-open" data-index="${i}">View destination</button>`;
}

function loadComparison(index) {
  const old = state.compare[index];
  old.job?.abort();
  const entry = { city: old.city, job: new AbortController() };
  state.compare[index] = entry;
  const from = state.db.home,
    to = countryMoney[entry.city.code];
  const signal = entry.job.signal;
  renderComparison(index);
  // Run both requests independently. A failed rate must not hide the weather.
  async function loadPart(key, request) {
    try {
      entry[key] = await request;
    } catch {
      entry[key + 'Error'] = true;
    }
    if (!signal.aborted) renderComparison(index);
  }
  const jobs = [loadPart('weather', getWeather(entry.city, signal))];
  if (to && from !== to) jobs.push(loadPart('rate', getRate(from, to, signal)));
  return Promise.all(jobs);
}
function refreshComparison() {
  const refresh = $('#refresh');
  refresh.classList.add('spin');
  const jobs = [loadComparison(0), loadComparison(1)];
  state.compareJobs = jobs;
  return Promise.allSettled(jobs).then(() => {
    if (state.compareJobs === jobs && state.page === 'compare') refresh.classList.remove('spin');
  });
}

export { refreshComparison, loadComparison, comparisonPage, renderComparison };
