// -----------------------------------------------------------------------------
// Swedish spot price driver.
//
// Reads the public day-ahead prices of the four Swedish bidding areas (SE1 to
// SE4) from elprisetjustnu.se: no account, no API key. Spot contracts of
// Vattenfall, Fortum, E.ON and the other Swedish suppliers follow these prices
// (the supplier adds its own margin and the grid fee on top, which this
// integration does not know).
//
// Everything here is pure or takes its dependencies (`fetchImpl`, `now`) as
// options, so the tests never touch the network.
// -----------------------------------------------------------------------------

const API_URL = 'https://www.elprisetjustnu.se/api/v1/prices';
const REQUEST_TIMEOUT_MS = 10_000;
// Prices of a day never change once published: a short cache only spares the
// provider (the widget, the scenes and the poll all read the same day).
const CACHE_TTL_MS = 10 * 60 * 1000;

export const AREAS = ['SE1', 'SE2', 'SE3', 'SE4'];
export const CURRENCIES = ['SEK', 'EUR'];

const cache = new Map();

export function clearPriceCache() {
  cache.clear();
}

// The provider publishes one file per calendar day of Sweden, whatever the
// timezone of the Gladys host.
const swedishDay = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** "YYYY-MM-DD" in Sweden for an instant. */
export function swedishDate(date) {
  return swedishDay.format(date);
}

const swedishClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "HH:MM" in Sweden for an instant. */
export function swedishTime(date) {
  return swedishClock.format(date);
}

export function priceUrl(area, day) {
  const [year, month, date] = day.split('-');
  return `${API_URL}/${year}/${month}-${date}_${area}.json`;
}

/** Round a price to 4 decimals (0.0001 SEK/kWh is far below any bill). */
export function roundPrice(value) {
  return Math.round(value * 10_000) / 10_000;
}

/**
 * Turn the provider payload into sorted `{ start, end, price }` intervals.
 * Entries that are not finite numbers are dropped.
 */
export function parsePrices(raw, currency = 'SEK') {
  if (!Array.isArray(raw)) {
    throw new Error('Unexpected response from the price provider');
  }
  const field = `${currency}_per_kWh`;
  return raw
    .map((entry) => ({
      start: new Date(entry.time_start),
      end: new Date(entry.time_end),
      price: entry[field],
    }))
    .filter(
      (item) =>
        Number.isFinite(item.start.getTime()) &&
        Number.isFinite(item.end.getTime()) &&
        typeof item.price === 'number' &&
        Number.isFinite(item.price),
    )
    .map((item) => ({ ...item, price: roundPrice(item.price) }))
    .sort((a, b) => a.start - b.start);
}

async function fetchDay(area, day, currency, fetchImpl, now) {
  const key = `${area}|${currency}|${day}`;
  const cached = cache.get(key);
  if (cached && now.getTime() - cached.at < CACHE_TTL_MS) {
    return cached.prices;
  }
  const response = await fetchImpl(priceUrl(area, day), {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  // Tomorrow's prices are published around 13:00: a 404 before is normal.
  if (response.status === 404) {
    cache.set(key, { at: now.getTime(), prices: [] });
    return [];
  }
  if (!response.ok) {
    throw new Error(`Price provider answered HTTP ${response.status}`);
  }
  const prices = parsePrices(await response.json(), currency);
  cache.set(key, { at: now.getTime(), prices });
  return prices;
}

/**
 * Load the prices of today and (when already published) tomorrow.
 * Today failing throws; tomorrow failing only leaves it empty.
 */
export async function loadPrices(config, { fetchImpl = fetch, now = new Date() } = {}) {
  const area = AREAS.includes(config.area) ? config.area : 'SE3';
  const currency = CURRENCIES.includes(config.currency) ? config.currency : 'SEK';
  const today = await fetchDay(area, swedishDate(now), currency, fetchImpl, now);
  const tomorrowDate = swedishDate(new Date(now.getTime() + 24 * 3600 * 1000));
  const tomorrow = await fetchDay(area, tomorrowDate, currency, fetchImpl, now).catch(() => []);
  return { area, currency, today, tomorrow };
}

/** The interval containing `now`, or undefined. */
export function currentInterval(prices, now = new Date()) {
  return prices.find((item) => item.start <= now && now < item.end);
}

/** Average, cheapest and most expensive interval of a day (undefined when empty). */
export function summarize(prices) {
  if (prices.length === 0) {
    return undefined;
  }
  let min = prices[0];
  let max = prices[0];
  let sum = 0;
  for (const item of prices) {
    if (item.price < min.price) min = item;
    if (item.price > max.price) max = item;
    sum += item.price;
  }
  return { average: roundPrice(sum / prices.length), min, max };
}

/**
 * Cheapest run of consecutive intervals lasting at least `hours`, among the
 * intervals not over yet. Resolves `{ start, end, average }` or undefined.
 */
export function cheapestWindow(prices, hours, now = new Date()) {
  const upcoming = prices.filter((item) => item.end > now);
  if (upcoming.length === 0) {
    return undefined;
  }
  const length = upcoming[0].end - upcoming[0].start;
  const count = Math.max(1, Math.ceil((hours * 3600 * 1000) / length));
  let best;
  for (let i = 0; i + count <= upcoming.length; i += 1) {
    const run = upcoming.slice(i, i + count);
    // A hole in the data (missing interval) breaks the run.
    const contiguous = run.every((item, j) => j === 0 || item.start - run[j - 1].end === 0);
    if (!contiguous) continue;
    const average = run.reduce((total, item) => total + item.price, 0) / run.length;
    if (!best || average < best.average) {
      best = { start: run[0].start, end: run[run.length - 1].end, average };
    }
  }
  return best && { ...best, average: roundPrice(best.average) };
}
