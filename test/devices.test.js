import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  CHEAPEST_PERIOD_TRIGGER,
  PRICE_CHANGED_TRIGGER,
  resetTriggerState,
  spotPrice,
} from '../src/devices/spotPrice.js';
import { clearPriceCache } from '../src/spotPrice.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, TODAY, TOMORROW, dayEntries, fakeFetch } from './helpers.js';

const config = normalizeConfig();

beforeEach(() => {
  clearPriceCache();
  resetTriggerState();
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.name}: ${column} is missing`);
        assert.notEqual(feature[column], null, `${feature.name}: ${column} is null`);
      }
      assert.ok(feature.min <= feature.max, `${feature.name}: min exceeds max`);
    }
  }
});

test('the device id does not depend on the configured area', () => {
  const gladys = createFakeGladys();
  const se1 = spotPrice.buildDevice(gladys, normalizeConfig({ area: 'SE1' }));
  const se4 = spotPrice.buildDevice(gladys, normalizeConfig({ area: 'SE4' }));
  assert.equal(se1.external_id, se4.external_id);
  assert.notEqual(se1.name, se4.name);
});

test('findBlueprintByDevice routes an external_id back to its blueprint', () => {
  const gladys = createFakeGladys();
  const device = spotPrice.buildDevice(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device), spotPrice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'unknown' }), undefined);
});

test('onPoll publishes the four prices', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  await spotPrice.onPoll(gladys, config, { fetchImpl, now: NOW });
  const states = gladys.fake.states.map((s) => s.state);
  assert.deepEqual(states, [1.4, 1.475, 1, 1.95]);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read fires nothing');
});

test('a new interval fires price_changed, and the cheapest one also fires its trigger', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  await spotPrice.onPoll(gladys, config, { fetchImpl, now: NOW });
  // Same interval: nothing.
  await spotPrice.onPoll(gladys, config, { fetchImpl, now: new Date(NOW.getTime() + 60_000) });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  // Next interval.
  await spotPrice.onPoll(gladys, config, { fetchImpl, now: new Date(NOW.getTime() + 900_000) });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [PRICE_CHANGED_TRIGGER],
  );
  assert.deepEqual(gladys.fake.sceneEvents[0].data, { area: 'SE3', price: 1.41, average: 1.475 });
});

test('the cheapest period of the day fires cheapest_period_started', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY) });
  const midnight = new Date('2026-12-17T23:55:00+01:00'); // yesterday's last interval
  const yesterday = '2026-12-17';
  const both = fakeFetch({ [TODAY]: dayEntries(TODAY), [yesterday]: dayEntries(yesterday) });
  await spotPrice.onPoll(gladys, config, { fetchImpl: both, now: midnight });
  await spotPrice.onPoll(gladys, config, { fetchImpl, now: new Date('2026-12-18T00:01:00+01:00') });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [PRICE_CHANGED_TRIGGER, CHEAPEST_PERIOD_TRIGGER],
  );
});

test('onPoll fails when the provider is down, so Gladys retries', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(
    spotPrice.onPoll(gladys, config, { fetchImpl: fakeFetch({ fail: true }), now: NOW }),
    /HTTP 500/,
  );
});

test('the test_connection action returns a message in four languages', async () => {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch({ [TODAY]: dayEntries(TODAY), [TOMORROW]: [] });
  const message = await spotPrice.actions.test_connection(gladys, { config, fetchImpl, now: NOW });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /1\.4/);
  }
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const gladys = createFakeGladys();
  const device = spotPrice.buildDevice(gladys, config);
  const reads = [];
  const original = spotPrice.onPoll;
  spotPrice.onPoll = async () => reads.push(Date.now());
  try {
    const poll = createPoller();
    const cfg = { ...config, poll_frequency: 300 };
    assert.equal(await poll(gladys, device, cfg), true);
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await poll(gladys, device, cfg), false, 'not due yet');
    t.mock.timers.tick(300_000);
    assert.equal(await poll(gladys, device, cfg), true);
    assert.equal(reads.length, 2);
  } finally {
    spotPrice.onPoll = original;
  }
});
