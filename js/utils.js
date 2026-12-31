// Reusable Utilities & Formatters
export const CURRENCIES = [
  'INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'SGD', 'THB', 'NZD', 'SEK', 'NOK', 'KRW', 'MXN', 'BRL', 'ZAR',
];

const COUNTRY_CURRENCY_MAP = {
  FR: 'EUR', DE: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR', PT: 'EUR', AT: 'EUR', BE: 'EUR', IE: 'EUR', FI: 'EUR', GR: 'EUR',
  GB: 'GBP', US: 'USD', IN: 'INR', JP: 'JPY', AU: 'AUD', CA: 'CAD', CH: 'CHF', CN: 'CNY', SG: 'SGD', TH: 'THB',
  NZ: 'NZD', SE: 'SEK', NO: 'NOK', KR: 'KRW', MX: 'MXN', BR: 'BRL', ZA: 'ZAR',
};

export function guessCurrencyByCountry(countryCode) {
  if (!countryCode) return 'EUR';
  return COUNTRY_CURRENCY_MAP[countryCode.toUpperCase()] || 'EUR';
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function debounce(fn, delay = 350) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${num.toFixed(2)} ${currency}`;
  }
}

export function formatDate(dateStr, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!dateStr) return '';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

export function formatDayName(dateStr) {
  return formatDate(dateStr, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatLocalTime(timezone) {
  if (!timezone) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(new Date());
  } catch {
    return timezone;
  }
}

export function formatSunTime(isoString) {
  if (!isoString) return '—';
  const timePart = isoString.split('T')[1];
  return timePart ? timePart.slice(0, 5) : isoString;
}

export function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getWeatherInfo(code) {
  const map = {
    0: { label: 'Clear sky', icon: '☀️', cls: 'condition-clear' },
    1: { label: 'Mainly clear', icon: '🌤️', cls: 'condition-clear' },
    2: { label: 'Partly cloudy', icon: '⛅', cls: 'condition-cloud' },
    3: { label: 'Overcast', icon: '☁️', cls: 'condition-cloud' },
    45: { label: 'Foggy', icon: '🌫️', cls: 'condition-cloud' },
    48: { label: 'Rime fog', icon: '🌫️', cls: 'condition-cloud' },
    51: { label: 'Light drizzle', icon: '🌦️', cls: 'condition-rain' },
    53: { label: 'Drizzle', icon: '🌦️', cls: 'condition-rain' },
    55: { label: 'Heavy drizzle', icon: '🌧️', cls: 'condition-rain' },
    61: { label: 'Light rain', icon: '🌦️', cls: 'condition-rain' },
    63: { label: 'Rain', icon: '🌧️', cls: 'condition-rain' },
    65: { label: 'Heavy rain', icon: '🌧️', cls: 'condition-rain' },
    71: { label: 'Light snow', icon: '🌨️', cls: 'condition-cloud' },
    73: { label: 'Snow', icon: '❄️', cls: 'condition-cloud' },
    75: { label: 'Heavy snow', icon: '❄️', cls: 'condition-cloud' },
    80: { label: 'Rain showers', icon: '🌦️', cls: 'condition-rain' },
    81: { label: 'Moderate showers', icon: '🌧️', cls: 'condition-rain' },
    82: { label: 'Violent showers', icon: '⛈️', cls: 'condition-rain' },
    95: { label: 'Thunderstorm', icon: '⛈️', cls: 'condition-rain' },
    96: { label: 'Thunderstorm & hail', icon: '⛈️', cls: 'condition-rain' },
    99: { label: 'Severe thunderstorm', icon: '⛈️', cls: 'condition-rain' },
  };
  return map[code] || { label: 'Variable', icon: '🌡️', cls: 'condition-cloud' };
}

export function getTodayISO() {
  return new Date().toISOString().split('T')[0];
}

export function addDaysISO(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function daysBetweenInclusive(startStr, endStr) {
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 1;
  return Math.round((e - s) / 86400000) + 1;
}
