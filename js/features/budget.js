// Automatic Budget Calculation & Category Breakdown
import { getActiveTrip } from '../state.js';
import { daysBetweenInclusive, escapeHtml, formatCurrency } from '../utils.js';
import { renderEmptyState } from '../ui/states.js';

export function renderBudgetSummary() {
  const container = document.getElementById('budgetSummaryContainer');
  if (!container) return;

  const trip = getActiveTrip();
  if (!trip) {
    renderEmptyState(
      container,
      'No active trip budget',
      'Create or open a trip to track total budget, spending, and category breakdown.'
    );
    return;
  }

  const totalBudget = Number(trip.budget) || 0;
  const spent = trip.activities.reduce((sum, a) => sum + (Number(a.cost) || 0), 0);
  const remaining = totalBudget - spent;
  const days = daysBetweenInclusive(trip.startDate, trip.endDate);
  const dailyAvg = spent / days;
  const pct = totalBudget > 0 ? Math.min(100, Math.round((spent / totalBudget) * 100)) : 0;
  const over = remaining < 0;

  const byCategory = trip.activities.reduce((acc, act) => {
    const key = act.category || 'Other';
    acc[key] = (acc[key] || 0) + (Number(act.cost) || 0);
    return acc;
  }, {});

  const categoryRows = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([cat, amt]) => `
      <div class="category-row">
        <span>${escapeHtml(cat)}</span>
        <strong>${escapeHtml(formatCurrency(amt, trip.currency))}</strong>
      </div>
    `
    )
    .join('');

  container.innerHTML = `
    <p class="trip-label">${escapeHtml(trip.name)} · ${escapeHtml(trip.destination?.name || 'Choose a city in Edit Trip')}</p>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.7rem;">
      <div class="stat-tile">
        <div class="stat-label">Total Budget</div>
        <div class="stat-value">${escapeHtml(formatCurrency(totalBudget, trip.currency))}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Amount Spent</div>
        <div class="stat-value">${escapeHtml(formatCurrency(spent, trip.currency))}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">${over ? 'Over Budget' : 'Remaining'}</div>
        <div class="stat-value" style="color:${over ? 'var(--danger)' : 'var(--success)'};">${escapeHtml(formatCurrency(Math.abs(remaining), trip.currency))}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Daily Average (${days}d)</div>
        <div class="stat-value">${escapeHtml(formatCurrency(dailyAvg, trip.currency))}</div>
      </div>
    </div>

    <div style="margin-top:0.85rem;">
      <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:600;">
        <span>Budget Used</span>
        <span>${totalBudget > 0 ? `${Math.round((spent / totalBudget) * 100)}%` : '0%'}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${over ? 'over-budget' : ''}" style="width:${pct}%;"></div>
      </div>
    </div>

    <div style="margin-top:0.75rem;">
      ${categoryRows || '<p class="text-muted">No spending recorded yet.</p>'}
    </div>
  `;
}
