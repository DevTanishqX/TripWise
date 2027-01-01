// Pure functions for dates, expenses and saved trips. No DOM or network calls here.
const categories = {
  Sightseeing: ['Landmark', '#ff703e'],
  Food: ['Utensils', '#e5a328'],
  Hotel: ['BedDouble', '#8270d8'],
  Transport: ['TrainFront', '#4285d9'],
  Shopping: ['ShoppingBag', '#d65f93'],
  Adventure: ['Mountain', '#269c83'],
  Other: ['Ticket', '#768392'],
};

// These places also make the search usable when the geocoding service is offline.
const cities = [
  ['Kyoto', 'Japan', 'JP', 'Kyoto', 35.0116, 135.7681, 'Asia/Tokyo', 1475183],
  ['Paris', 'France', 'FR', 'Île-de-France', 48.8566, 2.3522, 'Europe/Paris', 2138551],
  ['Ubud', 'Indonesia', 'ID', 'Bali', -8.5069, 115.2625, 'Asia/Makassar'],
  ['London', 'United Kingdom', 'GB', 'England', 51.5074, -0.1278, 'Europe/London'],
  ['Dubai', 'United Arab Emirates', 'AE', 'Dubai', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Tokyo', 'Japan', 'JP', 'Tokyo', 35.6895, 139.6917, 'Asia/Tokyo'],
  ['New York City', 'United States', 'US', 'New York', 40.7128, -74.006, 'America/New_York'],
  ['Agra', 'India', 'IN', 'Uttar Pradesh', 27.1767, 78.0081, 'Asia/Kolkata'],
  ['Bengaluru', 'India', 'IN', 'Karnataka', 12.9716, 77.5946, 'Asia/Kolkata'],
  ['Lucknow', 'India', 'IN', 'Uttar Pradesh', 26.8467, 80.9462, 'Asia/Kolkata'],
  ['Panaji', 'India', 'IN', 'Goa', 15.49, 73.8278, 'Asia/Kolkata'],
  ['Mumbai', 'India', 'IN', 'Maharashtra', 19.076, 72.8777, 'Asia/Kolkata'],
  ['New Delhi', 'India', 'IN', 'Delhi', 28.6139, 77.209, 'Asia/Kolkata'],
  ['Jaipur', 'India', 'IN', 'Rajasthan', 26.9124, 75.7873, 'Asia/Kolkata'],
  ['Manali', 'India', 'IN', 'Himachal Pradesh', 32.2396, 77.1887, 'Asia/Kolkata'],
  ['Kolkata', 'India', 'IN', 'West Bengal', 22.5726, 88.3639, 'Asia/Kolkata'],
  ['Chennai', 'India', 'IN', 'Tamil Nadu', 13.0827, 80.2707, 'Asia/Kolkata'],
  ['Hyderabad', 'India', 'IN', 'Telangana', 17.385, 78.4867, 'Asia/Kolkata'],
  ['Pune', 'India', 'IN', 'Maharashtra', 18.52, 73.8567, 'Asia/Kolkata'],
  ['Varanasi', 'India', 'IN', 'Uttar Pradesh', 25.3176, 82.9739, 'Asia/Kolkata'],
  ['Amsterdam', 'Netherlands', 'NL', 'North Holland', 52.3676, 4.9041, 'Europe/Amsterdam'],
  ['Rome', 'Italy', 'IT', 'Lazio', 41.9028, 12.4964, 'Europe/Rome'],
  ['Barcelona', 'Spain', 'ES', 'Catalonia', 41.3851, 2.1734, 'Europe/Madrid'],
  ['Berlin', 'Germany', 'DE', 'Berlin', 52.52, 13.405, 'Europe/Berlin'],
  ['Bangkok', 'Thailand', 'TH', 'Bangkok', 13.7563, 100.5018, 'Asia/Bangkok'],
  ['Singapore', 'Singapore', 'SG', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
  ['Sydney', 'Australia', 'AU', 'New South Wales', -33.8688, 151.2093, 'Australia/Sydney'],
  ['Toronto', 'Canada', 'CA', 'Ontario', 43.6532, -79.3832, 'America/Toronto'],
  ['San Francisco', 'United States', 'US', 'California', 37.7749, -122.4194, 'America/Los_Angeles'],
  ['Paris', 'United States', 'US', 'Texas', 33.6609, -95.5555, 'America/Chicago'],
  ['Paris', 'United States', 'US', 'Tennessee', 36.302, -88.3267, 'America/Chicago'],
  ['Osaka', 'Japan', 'JP', 'Osaka', 34.6937, 135.5023, 'Asia/Tokyo'],
  ['Seoul', 'South Korea', 'KR', 'Seoul', 37.5665, 126.978, 'Asia/Seoul'],
].map(([name, country, code, region, lat, lon, zone, population]) => ({
  name,
  country,
  code,
  region,
  lat,
  lon,
  zone,
  population,
}));

const countryMoney = {
  IN: 'INR',
  JP: 'JPY',
  GB: 'GBP',
  US: 'USD',
  AE: 'AED',
  CA: 'CAD',
  TH: 'THB',
  ID: 'IDR',
  AU: 'AUD',
  MY: 'MYR',
  HK: 'HKD',
  KR: 'KRW',
  SG: 'SGD',
  SE: 'SEK',
  NO: 'NOK',
  NZ: 'NZD',
  CN: 'CNY',
  ZA: 'ZAR',
  TR: 'TRY',
  BR: 'BRL',
  MX: 'MXN',
  IS: 'ISK',
  CH: 'CHF',
  VN: 'VND',
  LK: 'LKR',
  PK: 'PKR',
  NP: 'NPR',
  PH: 'PHP',
  BD: 'BDT',
  DK: 'DKK',
  CZ: 'CZK',
  TW: 'TWD',
  SA: 'SAR',
  IL: 'ILS',
  EG: 'EGP',
  MA: 'MAD',
  PL: 'PLN',
  HU: 'HUF',
  QA: 'QAR',
  MV: 'MVR',
  KE: 'KES',
  RO: 'RON',
  PE: 'PEN',
  CL: 'CLP',
  AR: 'ARS',
  RU: 'RUB',
  CO: 'COP',
  KH: 'KHR',
};
for (const code of 'AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ')) {
  countryMoney[code] = 'EUR';
}
const currencies = [...new Set(Object.values(countryMoney))].sort();

function uid() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function cityKey(city) {
  // The API and offline list can label the same region differently.
  const name = city.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return [name, city.code, Math.round(city.lat * 10), Math.round(city.lon * 10)].join('|');
}

function localMatches(query) {
  const term = query.trim().toLowerCase();
  return cities.filter((c) => {
    const alias = c.name === 'Bengaluru' ? 'Bangalore' : '';
    return [c.name, c.region, c.country, alias].join(' ').toLowerCase().includes(term);
  });
}

// Use UTC for calendar arithmetic. A local midnight can move when daylight saving starts.
function addDays(iso, days) {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
function duration(trip) {
  return 1 + daysBetween(trip.start, trip.end);
}

// Integer cents keep the sum of, for example, 0.1 and 0.2 exact.
function total(items) {
  return items.reduce((sum, item) => sum + Math.round(item.cost * 100), 0) / 100;
}
function stats(trip) {
  const byCategory = {},
    paidByCategory = {};
  for (const category of Object.keys(categories)) {
    const matching = trip.items.filter((item) => item.category === category);
    if (!matching.length) continue;
    byCategory[category] = total(matching);
    paidByCategory[category] = total(matching.filter((item) => item.paid));
  }
  const planned = total(trip.items);
  const paid = total(trip.items.filter((item) => item.paid));
  const left = Math.round((trip.budget - planned) * 100) / 100;
  return {
    byCategory,
    paidByCategory,
    planned,
    paid,
    paidPercent: (paid / trip.budget) * 100,
    balance: Math.round((trip.budget - paid) * 100) / 100,
    left,
    average: planned / duration(trip),
    percent: (planned / trip.budget) * 100,
  };
}

function selectItems(trip, day, category, sort) {
  const result = trip.items.filter(
    (item) => (!day || day === item.date) && (!category || category === item.category)
  );
  if (sort === 'time') result.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return result;
}

function duplicateTrip(trip) {
  const copy = JSON.parse(JSON.stringify(trip));
  copy.id = uid();
  copy.name += ' (copy)';
  copy.created = new Date().toISOString();
  copy.sample = false;
  copy.items.forEach((item) => (item.id = uid()));
  return copy;
}

function exampleTrip() {
  const start = addDays(new Date().toISOString().slice(0, 10), 10);
  const rows = [
    [0, '08:00', '10:00', 'Fushimi Inari Shrine', 'Fushimi Ward', 'Sightseeing', 0, true],
    [0, '11:30', '13:00', 'Lunch at Nishiki Market', 'Nakagyo Ward', 'Food', 2350, true],
    [0, '14:00', '15:00', 'Check in at the ryokan', 'Gion', 'Hotel', 24000, true],
    [0, '16:30', '18:00', 'Gion walking tour', 'Hanamikoji Street', 'Sightseeing', 3100, false],
    [1, '08:30', '10:00', 'Arashiyama Bamboo Grove', 'Arashiyama', 'Sightseeing', 0, false],
    [1, '10:30', '12:00', 'Sagano scenic railway', 'Saga Station', 'Transport', 4200, false],
    [2, '10:00', '11:30', 'Kintsugi workshop', 'Higashiyama', 'Sightseeing', 4500, false],
    [3, '12:00', '13:00', 'Soba lunch', 'Pontocho Alley', 'Food', 2050, false],
    [4, '09:00', '10:30', 'Train to Kansai Airport', 'Kyoto Station', 'Transport', 3000, false],
  ];
  const items = rows.map(([day, startTime, end, name, location, category, cost, paid]) => ({
    id: uid(),
    date: addDays(start, day),
    start: startTime,
    end,
    name,
    location,
    category,
    cost,
    paid,
    stop: 0,
    notes: '',
  }));
  return {
    id: uid(),
    name: 'Kyoto getaway',
    created: new Date().toISOString(),
    sample: true,
    places: [cities[0]],
    start,
    end: addDays(start, 4),
    currency: 'INR',
    budget: 90000,
    notes: '',
    items,
  };
}

export {
  cityKey,
  currencies,
  addDays,
  duplicateTrip,
  exampleTrip,
  cities,
  daysBetween,
  uid,
  selectItems,
  categories,
  countryMoney,
  stats,
  duration,
  total,
  localMatches,
};
