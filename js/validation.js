// Form Validation & Conflict Detection Rules
import { timeToMinutes } from './utils.js';

export function validateSearch(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) return 'Please enter a city or destination name.';
  if (trimmed.length < 2) return 'Please enter at least 2 characters to search.';
  return null;
}

export function validateCurrencyForm({ amount, from, to }) {
  if (amount === '' || amount === null || amount === undefined) {
    return 'Amount cannot be empty.';
  }
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Amount must be a valid number.';
  if (num <= 0) return 'Amount must be greater than zero.';
  if (!from) return 'Please select a source currency.';
  if (!to) return 'Please select a destination currency.';
  if (from === to) return 'Source and destination currencies must be different.';
  return null;
}

export function validateActivityForm(data) {
  if (!data.title?.trim()) return 'Activity title is required.';
  if (!data.date) return 'Date is required.';
  if (!data.startTime) return 'Start time is required.';
  if (!data.endTime) return 'End time is required.';
  if (timeToMinutes(data.endTime) <= timeToMinutes(data.startTime)) {
    return 'End time must be after start time.';
  }
  if (!data.location?.trim()) return 'Location cannot be empty.';
  const cost = Number(data.cost);
  if (!Number.isFinite(cost) || cost < 0) {
    return 'Estimated cost cannot be negative.';
  }
  return null;
}

export function validateTripForm(data) {
  if (!data.name?.trim()) return 'Trip name is required.';
  if (!data.startDate) return 'Start date is required.';
  if (!data.endDate) return 'End date is required.';
  if (data.endDate < data.startDate) {
    return 'End date cannot be before the start date.';
  }
  if (data.budget === '') return 'Enter a trip budget.';
  const budget = Number(data.budget);
  if (!Number.isFinite(budget) || budget <= 0) {
    return 'Trip budget must be greater than zero.';
  }
  if (!data.destination) return 'Choose a destination from the city results.';
  if (!data.currency) return 'Please select a budget currency.';
  return null;
}

export function findOverlappingActivities(activities, candidate, ignoreId = null) {
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = timeToMinutes(candidate.endTime);

  return activities.filter((act) => {
    if (act.id === ignoreId) return false;
    if (act.date !== candidate.date) return false;
    const aStart = timeToMinutes(act.startTime);
    const aEnd = timeToMinutes(act.endTime);
    return cStart < aEnd && aStart < cEnd;
  });
}

export function detectAllOverlaps(activities) {
  const byDate = {};
  for (const act of activities) {
    if (!byDate[act.date]) byDate[act.date] = [];
    byDate[act.date].push(act);
  }

  const overlappingIds = new Set();
  const conflicts = [];

  for (const [date, list] of Object.entries(byDate)) {
    const sorted = [...list].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        if (timeToMinutes(a.startTime) < timeToMinutes(b.endTime) && timeToMinutes(b.startTime) < timeToMinutes(a.endTime)) {
          overlappingIds.add(a.id);
          overlappingIds.add(b.id);
          conflicts.push({ date, a, b });
        }
      }
    }
  }

  return { overlappingIds, conflicts };
}
