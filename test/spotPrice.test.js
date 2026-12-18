import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  cheapestWindow,
  clearPriceCache,
  currentInterval,
  loadPrices,
  parsePrices,
  priceUrl,
  summarize,
  swedishDate,
  swedishTime,
} from '../src/spotPrice.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, TODAY, TOMORROW, dayEntries, fakeFetch } from './helpers.js';

beforeEach(() => clearPriceCache());

test('priceUrl targets the provider file of the day and the area', () => {
  assert.equal(
    priceUrl('SE3', '2026-12-18'),
    'https://www.elprisetjustnu.se/api/v1/prices/2026/12-18_SE3.json',
  );
});

test('swedishDate and swedishTime use the Swedish clock', () => {
  const late = new Date('2026-12-18T23:30:00Z'); // 00:30 on the 19th in Sweden
  assert.equal(swedishDate(late), '2026-12-19');
  assert.equal(swedishTime(late), '00:30');
});

test('parsePrices picks the currency, rounds, sorts and drops invalid entries', () => {
  const [a, b] = dayEntries(TODAY);
  const prices = parsePrices(
    [b, { ...a, SEK_per_kWh: 'x' }, a, { ...a, time_start: 'nope' }],
    'SEK',
  );
  assert.equal(prices.length, 2);
  assert.ok(prices[0].start < prices[1].start);
  assert.equal(parsePrices([{ ...a, EUR_per_kWh: 0.123456 }], 'EUR')[0].price, 0.1235);
  assert.throws(() => parsePrices({}), /Unexpected response/);
});

test('loadPrices reads today and tomorrow, and caches the answers', async () => {
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY), [TOMORROW]: dayEntries(TOMORROW) });
  const config = normalizeConfig({ area: 'SE4' });
  const result = await loadPrices(config, { fetchImpl, now: NOW });
  assert.equal(result.area, 'SE4');
  assert.equal(result.today.length, 96);
  assert.equal(result.tomorrow.length, 96);
  assert.ok(fetchImpl.calls.every((url) => url.endsWith('_SE4.json')));
  await loadPrices(config, { fetchImpl, now: NOW });
  assert.equal(fetchImpl.calls.length, 2, 'the second read comes from the cache');
});

test('tomorrow not published yet (404) is an empty list, not an error', async () => {
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  const result = await loadPrices(normalizeConfig(), { fetchImpl, now: NOW });
  assert.deepEqual(result.tomorrow, []);
});

test('a provider failure for today is thrown', async () => {
  const fetchImpl = fakeFetch({ fail: true });
  await assert.rejects(loadPrices(normalizeConfig(), { fetchImpl, now: NOW }), /HTTP 500/);
});

test('currentInterval and summarize read the day', () => {
  const prices = parsePrices(dayEntries(TODAY));
  const current = currentInterval(prices, NOW);
  assert.equal(current.start.toISOString(), new Date('2026-12-18T10:00:00+01:00').toISOString());
  const summary = summarize(prices);
  assert.equal(summary.min.price, 1);
  assert.equal(summary.max.price, 1.95);
  assert.equal(summary.average, 1.475);
  assert.equal(summarize([]), undefined);
});

test('cheapestWindow finds the cheapest run still to come', () => {
  const prices = parsePrices(dayEntries(TODAY));
  const tomorrow = parsePrices(dayEntries(TOMORROW));
  // Prices rise through the day: the cheapest run still to come is the next
  // intervals, unless tomorrow (starting low again) is published.
  const today = cheapestWindow(prices, 1, NOW);
  assert.equal(swedishTime(today.start), '10:00');
  const both = cheapestWindow([...prices, ...tomorrow], 2, NOW);
  assert.equal(swedishTime(both.start), '00:00');
  assert.equal(both.average, 1.035);
  assert.equal(cheapestWindow([], 2, NOW), undefined);
});
