import { categories, stats, selectItems } from '../utils.js';
import { icon, money, button, noTrip, heading, empty, shortDate } from '../ui/states.js';
import { state, activeTrip } from '../state.js';
import { converter } from './currency.js';
import { activityCard } from '../ui/activity.js';

// The category links always use the complete itinerary, even when one day is selected.
function dashboardCosts(b, currency) {
  const categoriesInUse = Object.keys(b.byCategory).sort((a, z) => b.byCategory[z] - b.byCategory[a]);
  const rows = categoriesInUse.map((name) => {
    const [symbol, color] = categories[name];
    return `<button data-action="budget-category" data-category="${name}" title="Show all ${name} activities">
      <span><i style="color:${color}">${icon(symbol, 15)}</i>${name}</span>
      <span>${money(b.paidByCategory[name], currency)}</span>
      <strong>${money(b.byCategory[name], currency)}</strong>
    </button>`;
  });
  return `<div class="cost-summary">
    <div class="cost-metrics">
      <div>Paid · ${Number(b.paidPercent.toFixed(2))}%<strong>${money(b.paid, currency)}</strong></div>
      <div>Balance after payments<strong class="${b.balance < 0 ? 'negative' : ''}">${money(b.balance, currency)}</strong></div>
      <div>Unpaid plans<strong>${money(b.planned - b.paid, currency)}</strong></div>
      <div>Daily average<strong>${money(b.average, currency)}</strong></div>
    </div>
    ${rows.length ? `<div class="cost-labels"><span>Category</span><span>Paid</span><span>Planned</span></div>${rows.join('')}` : '<p class="muted">Add an activity to see spending by category.</p>'}
  </div>`;
}

function budgetCard(t) {
  const b = stats(t),
    code = t.currency;
  const pct = Math.max(0, Math.min(100, b.percent));
  return `<section class="card budget-card">
    <div class="card-title"><h2>Trip budget</h2>${button('edit-budget', 'Edit budget', 'Pencil')}</div>
    <div class="budget-main">
      <div class="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" stroke="var(--subtle)" fill="none" stroke-width="12"/>
          <circle cx="60" cy="60" r="52" stroke="var(--accent)" fill="none" stroke-width="12"
            stroke-linecap="${pct ? 'round' : 'butt'}" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 60 60)"/>
        </svg>
        <span><strong>${b.percent > 999 ? '999+' : Math.round(b.percent)}%</strong>Allocated</span>
      </div>
      <div class="budget-totals">
        <div><span><i></i>Planned</span><strong>${money(b.planned, code)}</strong></div>
        <div><span><i></i>${b.left < 0 ? 'Over budget (plan)' : 'Left after plans'}</span>
          <strong class="${b.left < 0 ? 'negative' : ''}">${money(Math.abs(b.left), code)}</strong></div>
      </div>
    </div>
    <div class="between total"><span>Total budget</span><strong>${money(t.budget, code)}</strong></div>
    ${state.page === 'dashboard' ? dashboardCosts(b, code) : ''}
    ${
      state.page === 'budget'
        ? '<button class="soft full" data-page="itinerary">View itinerary</button>'
        : '<button class="soft full" data-page="budget">' +
          icon('Wallet', 17) +
          ' Manage expenses</button>'
    }
  </section>`;
}

function budgetPage() {
  const t = activeTrip();
  if (!t) return noTrip() + converter();
  const b = stats(t),
    code = t.currency;
  const list = selectItems(t, '', '', 'time');
  const breakdown = Object.entries(b.byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([category, n]) => {
      const [symbol, color] = categories[category];
      const percent = b.planned ? (n / b.planned) * 100 : 0;
      return `<div class="bar-row"><div class="between"><span class="row">${icon(symbol, 17)}${category}</span><strong>${money(n, code)}</strong></div>
      <div class="bar"><div style="background:${color};width:${percent}%"></div></div></div>`;
    })
    .join('');
  return (
    heading(
      'Budget',
      t.name + ' · ' + code,
      '<button class="primary" data-action="add-activity">' + icon('Plus') + ' Add expense</button>'
    ) +
    `
    <div class="columns"><div class="stack">
      <section class="card"><h2>Expenses by category</h2>
        <div class="totals">${[
          ['Planned', b.planned],
          [`Paid · ${Number(b.paidPercent.toFixed(2))}%`, b.paid],
          ['Daily average', b.average],
        ]
          .map(([label, n]) => `<div><small>${label}</small><strong>${money(n, code)}</strong></div>`)
          .join('')}</div>
        ${breakdown || empty('No costs yet', 'Add activities to see the breakdown.')}
        <p class="muted">Planned costs include paid expenses. The daily average covers the whole trip.</p>
        <div class="between total paid-total"><span>Unpaid plans</span><strong>${money(b.planned - b.paid, code)}</strong></div>
        <div class="between"><span>Balance after payments</span><strong>${money(b.balance, code)}</strong></div>
      </section>
      <section class="card"><h2>Expense history</h2><p class="muted">Select a payment status to change it.</p>
      ${
        list
          .map(
            (item) =>
              `<div class="day-label">${shortDate(item.date)}</div>${activityCard(item, t, false)}`
          )
          .join('') || empty('No expenses yet', 'Each activity adds a line here.')
      }</section></div>
      <div class="stack">${budgetCard(t)}${converter()}</div></div>`
  );
}

export { budgetCard, budgetPage };
