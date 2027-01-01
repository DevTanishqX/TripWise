import { state } from '../state.js';
import { icon, esc, options, button, $, loading, failed, shortDate, money } from '../ui/states.js';
import { currencies } from '../utils.js';
import { validCost } from '../validation.js';
import { getRate } from '../api.js';

function converter() {
  const fx = state.fx;
  return `<section class="card converter">
    <div class="card-title"><h2>Currency converter</h2>${icon('Coins', 21)}</div>
    <form id="convert-form" novalidate>
      <label>Amount<input type="number" inputmode="decimal" name="amount" value="${esc(fx.amount)}" required step="any" min="0"></label>
      <div class="pair">
        <label>From<select name="from">${options(currencies, fx.from)}</select></label>
        ${button('swap', 'Swap currencies', 'ArrowLeftRight')}
        <label>To<select name="to">${options(currencies, fx.to)}</select></label>
      </div>
      <div id="converted" aria-live="polite"></div>
      <button class="secondary full" id="convert" type="submit">Convert</button>
    </form>
  </section>`;
}
function renderConversion() {
  const output = $('#converted');
  if (!output) return;
  const fx = state.fx;
  $('#convert').disabled = fx.loading;
  if (fx.loading) output.innerHTML = loading('Checking rate…');
  else if (fx.invalid) output.textContent = fx.invalid;
  else if (fx.error) output.innerHTML = failed('Exchange rate unavailable.', 'rate');
  else if (fx.quote) {
    const q = fx.quote;
    const updated = shortDate(q.date, { year: 'numeric', month: 'short', day: 'numeric' });
    output.innerHTML = `<strong>${money(Number(fx.amount) * q.rate, q.to)}</strong>
      <small>1 ${q.from} = ${Number(q.rate.toPrecision(6))} ${q.to} · ${updated}</small>`;
  } else output.textContent = 'Choose currencies and select Convert.';
}

function readConverter() {
  const form = $('#convert-form');
  if (!form) return;
  const fx = state.fx;
  fx.controller?.abort();
  fx.loading = false;
  fx.error = false;
  fx.invalid = '';
  fx.quote = null;
  fx.amount = form.elements.amount.value;
  fx.from = form.elements.from.value;
  fx.to = form.elements.to.value;
  renderConversion();
}
async function convert() {
  const fx = state.fx;
  fx.controller?.abort();
  fx.error = false;
  fx.quote = null;
  fx.invalid = '';
  fx.loading = false;
  if (!validCost(Number(fx.amount)) || Number(fx.amount) <= 0)
    fx.invalid = 'Enter an amount greater than zero.';
  else if (!fx.from || !fx.to || fx.from === fx.to) fx.invalid = 'Choose two different currencies.';
  if (fx.invalid) return renderConversion();
  const job = new AbortController();
  fx.controller = job;
  fx.loading = true;
  renderConversion();
  try {
    const quote = await getRate(fx.from, fx.to, job.signal);
    if (!job.signal.aborted) fx.quote = quote;
  } catch {
    if (!job.signal.aborted) fx.error = true;
  } finally {
    if (!job.signal.aborted) {
      fx.loading = false;
      renderConversion();
    }
  }
}

export { convert, readConverter, converter, renderConversion };
