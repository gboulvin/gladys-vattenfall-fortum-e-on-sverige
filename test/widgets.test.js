import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SPOT_PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { clearPriceCache } from '../src/spotPrice.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, TODAY, dayEntries, fakeFetch } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[SPOT_PRICES_WIDGET];
const okFetch = () => fakeFetch({ [TODAY]: dayEntries(TODAY) });

beforeEach(() => clearPriceCache());

const getContent = (fetchImpl = okFetch()) =>
  widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
    fetchImpl,
    now: NOW,
  });

test('the spot_prices content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the content is still valid when the provider is down', async () => {
  const content = await getContent(fakeFetch({ fail: true }));
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the live tile references a feature the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button is handled and answers a short toast', async () => {
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      settings: {},
      config,
      fetchImpl: okFetch(),
      now: NOW,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
