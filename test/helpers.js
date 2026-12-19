// Fake price provider for the tests: never touches the network.
import { swedishDate } from '../src/spotPrice.js';

// 15-minute entries of one Swedish day starting at 00:00 +01:00 (winter).
// SEK price of entry i = base + (i % 96) / 100, so the cheapest is the first.
export function dayEntries(day, base = 1) {
  const start = new Date(`${day}T00:00:00+01:00`).getTime();
  return Array.from({ length: 96 }, (_, i) => ({
    SEK_per_kWh: base + i / 100,
    EUR_per_kWh: (base + i / 100) / 10,
    EXR: 10,
    time_start: new Date(start + i * 900_000).toISOString(),
    time_end: new Date(start + (i + 1) * 900_000).toISOString(),
  }));
}

/**
 * Build a fetch stand-in. `days` maps "YYYY-MM-DD" to the entries (absent day
 * = 404). `calls` records the requested URLs.
 */
export function fakeFetch(days) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const match = url.match(/\/(\d{4})\/(\d{2})-(\d{2})_SE\d\.json$/);
    const entries = match && days[`${match[1]}-${match[2]}-${match[3]}`];
    if (days.fail) return { ok: false, status: 500, json: async () => ({}) };
    if (!entries) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => entries };
  };
  impl.calls = calls;
  return impl;
}

export const NOW = new Date('2026-12-18T10:05:00+01:00');
export const TODAY = swedishDate(NOW);
export const TOMORROW = swedishDate(new Date(NOW.getTime() + 24 * 3600 * 1000));
