// Currency Converter (Frankfurter API)
import { convertCurrency } from '../api.js';
import { state, setLoading, setError } from '../state.js';
import { CURRENCIES, escapeHtml, formatCurrency, guessCurrencyByCountry } from '../utils.js';
import { validateCurrencyForm } from '../validation.js';
import { renderLoadingState, renderErrorState, showToast } from '../ui/states.js';

export function populateCurrencySelects() {
  const optionsHtml = CURRENCIES.map((c) => `<option value="${c}">${c}</option>`).join('');
  const ids = ['currencyFrom', 'currencyTo', 'tripCurrency', 'defaultBaseCurrency'];

  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = optionsHtml;
  });

  const fromEl = document.getElementById('currencyFrom');
  const toEl = document.getElementById('currencyTo');
  const tripCurr = document.getElementById('tripCurrency');
  const defCurr = document.getElementById('defaultBaseCurrency');

  if (fromEl) fromEl.value = state.currency.from || state.defaultCurrency || 'INR';
  toEl.insertAdjacentHTML('afterbegin', '<option value="">Choose…</option>');
  toEl.value = state.currency.to;
  if (tripCurr) tripCurr.value = state.defaultCurrency || 'INR';
  if (defCurr) defCurr.value = state.defaultCurrency || 'INR';
}

let rateRequest;

export function clearConversion(message = '') {
  rateRequest?.abort();
  state.currency.result = null;
  setLoading('currency', false);
  setError('currency', null);
  const button = document.getElementById('currencyConvertBtn');
  button.disabled = false;
  button.textContent = 'Convert Currency';
  document.getElementById('currencyError').classList.add('hidden');
  renderCurrencyResult();
  if (message) document.querySelector('#currencyResultContainer p').textContent = message;
}

export function setDestinationCurrency(city, trip) {
  const sameTrip = city && trip?.destination?.id === city.id;
  const from = sameTrip ? trip.currency : state.defaultCurrency;
  const to = city ? guessCurrencyByCountry(city.countryCode) : (from === 'EUR' ? 'USD' : 'EUR');
  const amount = document.getElementById('currencyAmount');

  // Use the saved budget only when viewing the trip it belongs to.
  if (sameTrip && trip.budget > 0) amount.value = trip.budget;
  else if (trip || !city) amount.value = amount.defaultValue;
  state.currency.from = from;
  state.currency.to = to === from ? '' : to;
  document.getElementById('currencyFrom').value = from;
  document.getElementById('currencyTo').value = state.currency.to;

  if (!city) return clearConversion();
  if (!to) return clearConversion('Choose the destination currency manually for this city.');
  if (to === from) return clearConversion(`This destination already uses ${from}. Choose another currency to convert.`);
  return runCurrencyConversion({ silent: true });
}

export async function runCurrencyConversion({ silent = false } = {}) {
  const amountInput = document.getElementById('currencyAmount');
  const fromEl = document.getElementById('currencyFrom');
  const toEl = document.getElementById('currencyTo');
  const errEl = document.getElementById('currencyError');
  const btn = document.getElementById('currencyConvertBtn');
  const resultWrap = document.getElementById('currencyResultContainer');

  const payload = {
    amount: amountInput?.value ?? state.currency.amount,
    from: fromEl?.value ?? state.currency.from,
    to: toEl?.value ?? state.currency.to,
  };

  clearConversion();
  const validationError = validateCurrencyForm(payload);
  if (validationError) {
    if (errEl) {
      errEl.textContent = validationError;
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (errEl) errEl.classList.add('hidden');
  state.currency.amount = Number(payload.amount);
  state.currency.from = payload.from;
  state.currency.to = payload.to;

  rateRequest = new AbortController();
  const { signal } = rateRequest;
  setLoading('currency', true);
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Converting...';
  }
  renderLoadingState(resultWrap, 'Calculating exchange rate...');

  try {
    const result = await convertCurrency(payload.amount, payload.from, payload.to, { signal });
    if (signal.aborted) return;
    state.currency.result = result;
    renderCurrencyResult(result);
    if (!silent) showToast(`Converted ${payload.from} to ${payload.to}`, 'success');
  } catch (err) {
    if (signal.aborted) return;
    setError('currency', err.message);
    renderErrorState(resultWrap, 'Currency conversion failed. Please try again.', 'currency');
    if (!silent) showToast('Currency conversion failed.', 'error');
  } finally {
    if (!signal.aborted) {
      setLoading('currency', false);
      btn.disabled = false;
      btn.textContent = 'Convert Currency';
    }
  }
}

export function renderCurrencyResult(result = state.currency.result) {
  const wrap = document.getElementById('currencyResultContainer');
  if (!wrap) return;
  if (!result) {
    wrap.innerHTML = `<p class="text-muted" style="text-align:center;margin-top:0.5rem;">Enter an amount and convert using live Frankfurter rates.</p>`;
    return;
  }

  wrap.innerHTML = `
    <div class="currency-result-box">
      <div class="text-muted">${escapeHtml(formatCurrency(result.amount, result.from))} =</div>
      <div class="currency-converted">${escapeHtml(formatCurrency(result.converted, result.to))}</div>
      <div class="text-muted" style="margin-top:0.35rem;font-size:0.8rem;">
        Rate: 1 ${escapeHtml(result.from)} = ${result.rate.toFixed(4)} ${escapeHtml(result.to)}
        <br />Last updated: ${escapeHtml(result.date)}
      </div>
    </div>
  `;
}

export function swapCurrencies() {
  const fromEl = document.getElementById('currencyFrom');
  const toEl = document.getElementById('currencyTo');
  if (!fromEl.value || !toEl.value) return;
  clearConversion();
  const temp = fromEl.value;
  fromEl.value = toEl.value;
  toEl.value = temp;
  state.currency.from = fromEl.value;
  state.currency.to = toEl.value;
}
