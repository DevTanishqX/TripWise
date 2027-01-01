import test from 'node:test';
import assert from 'node:assert/strict';
import * as utils from './js/utils.js';
import * as storage from './js/storage.js';
import * as validation from './js/validation.js';
import { state } from './js/state.js';
import * as api from './js/api.js';

const m = { ...utils, ...storage, ...validation, ...api };
// Only the network response is mocked. Parsing and validation use the app code.
function load(response) {
  test.mock.method(globalThis, 'fetch', response);
  return api;
}
test.afterEach(() => test.mock.restoreAll());
const mock = (data) => async () => ({ ok: true, json: async () => data });
test('dates include both travel days and work across leap days', () => {
  assert.equal(m.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(m.duration({ start: '2026-12-31', end: '2027-01-04' }), 5);
  assert.equal(m.validDate('2027-02-29'), false);
});
test('total works with fractional amounts and empty days', () => {
  assert.equal(m.total([{ cost: 0.1 }, { cost: 0.2 }]), 0.3);
  assert.equal(m.total([]), 0);
});
test('budget separates planned, paid, remaining and daily average', () => {
  const b = m.stats(m.exampleTrip());
  assert.equal(b.planned, 43200);
  assert.equal(b.left, 46800);
  assert.equal(b.average, 8640);
  assert.equal(b.paid, 26350);
  assert.equal(b.byCategory.Food, 4400);
  assert.equal(b.percent, 48);
  assert.equal(b.balance, 63650);
  assert.equal(b.paidPercent.toFixed(2), '29.28');
});
test('edits, overspending and deletions update totals without a second ledger', () => {
  const trip = m.exampleTrip();
  trip.budget = 1200;
  trip.items = [{ ...trip.items[0], cost: 1450 }];
  assert.equal(m.stats(trip).left, -250);
  trip.items[0].cost = 1200;
  assert.equal(m.stats(trip).percent, 100);
  trip.items.pop();
  assert.equal(m.stats(trip).left, 1200);
});
test('date and category filters work together without changing the source', () => {
  const trip = m.exampleTrip();
  const all = m.selectItems(trip, '', 'Food', 'time');
  assert.equal(all.length, 2);
  assert.equal(m.selectItems(trip, trip.start, 'Food', 'time').length, 1);
  assert.equal(trip.items.length, 9);
});
test('overlap includes full containment, excludes touching endpoints and self-edits', () => {
  const t = m.exampleTrip(),
    a = t.items[0];
  t.items = [a];
  const next = { ...a, id: 'new', start: '09:30', end: '11:00' };
  assert.match(m.validateActivity(t, next), /overlaps/);
  assert.match(m.validateActivity(t, { ...next, start: '07:00' }), /overlaps/);
  assert.equal(m.validateActivity(t, { ...next, start: '10:00' }), '');
  assert.equal(m.validateActivity(t, a), '');
  assert.equal(m.validateActivity(t, { ...next, date: t.end }), '');
});
test('reject invalid dates, locations, costs and backwards times', () => {
  const t = m.exampleTrip(),
    a = t.items[0];
  for (const patch of [
    { location: ' ' },
    { name: '' },
    { date: m.addDays(t.end, 1) },
    { start: '11:00' },
    { cost: -1 },
    { cost: NaN },
  ])
    assert.ok(m.validateActivity(t, { ...a, ...patch }));
});
test('trip copy is independent, down to its activities', () => {
  const t = m.exampleTrip(),
    c = m.duplicateTrip(t);
  c.items[0].cost = 1;
  assert.notEqual(t.id, c.id);
  assert.notEqual(t.items[0].id, c.items[0].id);
  assert.equal(t.items[0].cost, 0);
});
test('saved data restores active trip, preferences and favourites', () => {
  const data = m.initialData(true);
  data.theme = 'dark';
  data.favourites.push(data.trips[0].places[0]);
  assert.equal(JSON.stringify(m.restoreData(JSON.stringify(data))), JSON.stringify(data));
  assert.equal(m.restoreData(JSON.stringify(m.initialData(false))).trips.length, 0);
});
test('malformed or invalid saved data is rejected before rendering', () => {
  assert.throws(() => m.restoreData('{'));
  assert.throws(() => m.restoreData('{"trips":[null],"favourites":[]}'));
  const data = m.initialData(true);
  data.trips[0].places[0] = { ...data.trips[0].places[0], zone: 'invalid' };
  assert.throws(() => m.restoreData(JSON.stringify(data)));
});
test('offline search handles duplicate city names and local aliases', () => {
  assert.ok(m.localMatches('Paris').length >= 3);
  assert.equal(m.localMatches('Bangalore')[0].name, 'Bengaluru');
});
test('geocoding result is mapped and missing results are allowed', async () => {
  const city = {
    name: 'Osaka',
    admin1: 'Osaka',
    country: 'Japan',
    country_code: 'JP',
    latitude: 34.7,
    longitude: 135.5,
    timezone: 'Asia/Tokyo',
  };
  assert.equal((await load(mock({ results: [city, city] })).searchCities('Osaka')).length, 1);
  assert.equal((await load(mock({})).searchCities('zzz')).length, 0);
});
test('currency rejects identical codes, accepts a valid quote and catches HTTP errors', async () => {
  await assert.rejects(m.getRate('INR', 'INR'), /different/);
  const data = { date: '2026-12-30', rate: 0.01 };
  assert.equal((await load(mock(data)).getRate('INR', 'EUR')).rate, 0.01);
  await assert.rejects(load(async () => ({ ok: false, status: 503 })).getRate('INR', 'EUR'), /503/);
});
test('weather distinguishes snow, rain and night and rejects incomplete data', async () => {
  assert.equal(m.condition(0, true)[1], 'moon');
  assert.equal(m.condition(71)[1], 'snow');
  assert.equal(m.condition(61)[1], 'rain');
  assert.equal(m.sampleForecast().days.length, 7);
  await assert.rejects(load(mock({})).getWeather(m.exampleTrip().places[0]), /Incomplete/);
});

function oldSave() {
  const destination = {
    name: 'Paris',
    country: 'France',
    region: 'Île-de-France',
    countryCode: 'FR',
    latitude: 48.86,
    longitude: 2.35,
    timezone: 'Europe/Paris',
  };
  const food = {
    id: 'a1',
    date: '2027-05-01',
    title: 'Lunch',
    startTime: '12:00',
    endTime: '13:00',
    cost: 1250,
    location: 'Café',
    category: 'Food',
  };
  const trip = {
    id: 't1',
    name: 'May visit',
    destination,
    currency: 'INR',
    budget: 15000,
    startDate: '2027-05-01',
    endDate: '2027-05-02',
    activities: [food],
    notes: 'Check train times',
  };
  return {
    trips: [trip],
    activeTripId: 't1',
    favourites: [destination],
    defaultCurrency: 'USD',
    theme: 'dark',
  };
}
test('previous site saves keep dates, preferences and their original data', () => {
  const old = oldSave(),
    before = JSON.stringify(old);
  const { db } = m.migrateTrips(old);
  assert.equal(db.activeId, 't1');
  assert.equal(db.home, 'USD');
  assert.equal(db.theme, 'dark');
  assert.equal(db.favourites[0].zone, 'Europe/Paris');
  assert.equal(db.trips[0].notes, 'Check train times');
  assert.equal(db.trips[0].items[0].paid, false);
  assert.equal(m.stats(db.trips[0]).left, 13750);
  assert.equal(JSON.stringify(old), before);
});
test('previous time conflicts are preserved for review', () => {
  const old = oldSave(),
    items = old.trips[0].activities;
  items.push({ ...items[0], id: 'a2', title: 'Meeting' });
  const db = m.restoreData(JSON.stringify(m.migrateTrips(old).db));
  assert.equal(db.trips[0].items.length, 2);
  assert.match(m.validateActivity(db.trips[0], db.trips[0].items[1]), /overlaps/);
});
test('malformed records do not remove valid legacy trips', () => {
  const old = oldSave();
  old.trips[0].activities.push(null);
  old.trips.push({ id: 'bad' });
  const result = m.migrateTrips(old);
  assert.equal(result.db.trips.length, 1);
  assert.equal(result.db.trips[0].items.length, 1);
  assert.match(result.storageWarning, /backup/);
});
test('marking lunch paid changes paid costs only', () => {
  const t = m.migrateTrips(oldSave()).db.trips[0];
  const before = m.stats(t);
  t.items[0].paid = true;
  const after = m.stats(t);
  assert.equal(before.paidByCategory.Food, 0);
  assert.equal(after.paidByCategory.Food, 1250);
  assert.equal(after.left, before.left);
  assert.equal(after.planned, before.planned);
});

test('a plan can be over budget before the actual payments are', () => {
  const trip = m.exampleTrip();
  trip.budget = 100;
  trip.items = [
    { category: 'Food', cost: 85.55, paid: true },
    { category: 'Hotel', cost: 20.2, paid: false },
  ];
  const before = m.stats(trip);
  assert.equal(before.balance, 14.45);
  assert.equal(before.left, -5.75);
  trip.items[1].paid = true;
  const after = m.stats(trip);
  assert.equal(after.balance, -5.75);
  assert.equal(after.left, before.left);
  assert.ok(after.paidPercent > 100);
});

test('loading stays active until all requests finish, even when one fails', async () => {
  let finish;
  load(async (url) => {
    if (url.includes('geocoding')) return { ok: false, status: 503 };
    return new Promise((resolve) => {
      finish = resolve;
    });
  });
  const quote = api.getRate('INR', 'EUR');
  const search = api.searchCities('Paris');
  assert.equal(state.pendingRequests, 2);
  await assert.rejects(search, /503/);
  assert.equal(state.pendingRequests, 1);
  finish(await mock({ rate: 0.01, date: '2027-01-01' })());
  await quote;
  assert.equal(state.pendingRequests, 0);
});

test('cancelling a city search clears the shared loading state', async () => {
  load(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      })
  );
  const job = new AbortController();
  const search = api.searchCities('London', job.signal);
  job.abort();
  await assert.rejects(search, { name: 'AbortError' });
  assert.equal(state.pendingRequests, 0);
});
