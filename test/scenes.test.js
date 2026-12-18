import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { CHEAPEST_PERIOD_TRIGGER, PRICE_CHANGED_TRIGGER } from '../src/devices/spotPrice.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { clearPriceCache } from '../src/spotPrice.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, TODAY, TOMORROW, dayEntries, fakeFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);

beforeEach(() => clearPriceCache());

test('refresh_prices returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, { config, fetchImpl, now: NOW });
  assert.deepEqual(outputs, { price: 1.4, average_price: 1.475, is_cheap: true });
  const declared = keysOf(declarationOf('scene_actions', 'refresh_prices').outputs);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key), `output ${key}`);
});

test('refresh_prices bypasses the cache', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  await SCENE_ACTIONS.refresh_prices(gladys, { config, fetchImpl, now: NOW });
  await SCENE_ACTIONS.refresh_prices(gladys, { config, fetchImpl, now: NOW });
  assert.equal(fetchImpl.calls.length, 4, 'today and tomorrow, twice');
});

test('refresh_prices fails when the provider is down', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.refresh_prices(gladys, {
      config,
      fetchImpl: fakeFetch({ fail: true }),
      now: NOW,
    }),
    /HTTP 500/,
  );
});

test('find_cheapest_window returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY), [TOMORROW]: dayEntries(TOMORROW) });
  const outputs = await SCENE_ACTIONS.find_cheapest_window(gladys, {
    fields: { hours: 2 },
    config,
    fetchImpl,
    now: NOW,
  });
  assert.equal(outputs.found, true);
  assert.equal(outputs.start, '00:00');
  assert.equal(outputs.starts_in_minutes, 835);
  assert.equal(outputs.average_price, 1.035);
  const declared = keysOf(declarationOf('scene_actions', 'find_cheapest_window').outputs);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key), `output ${key}`);
});

test('find_cheapest_window reports found: false when no price is left', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY).slice(0, 4) });
  const outputs = await SCENE_ACTIONS.find_cheapest_window(gladys, {
    fields: { hours: 1 },
    config,
    fetchImpl,
    now: NOW,
  });
  assert.deepEqual(outputs, { found: false });
});

test('trigger variables and filters match what the device sends', () => {
  for (const key of [PRICE_CHANGED_TRIGGER, CHEAPEST_PERIOD_TRIGGER]) {
    const trigger = declarationOf('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const sent of ['area', 'price', 'average']) {
      assert.ok(declared.includes(sent), `${key}: "${sent}" is not declared`);
    }
  }
  const areas = declarationOf('scene_triggers', PRICE_CHANGED_TRIGGER).fields[0].options;
  assert.ok(areas.some((o) => o.value === config.area));
});
