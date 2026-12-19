import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps valid user values', () => {
  const config = normalizeConfig({ area: 'SE1', currency: 'EUR', poll_frequency: 600 });
  assert.equal(config.area, 'SE1');
  assert.equal(config.currency, 'EUR');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ poll_frequency: '600' });
  assert.equal(config.poll_frequency, 600);
  assert.equal(typeof config.poll_frequency, 'number');
});

test('normalizeConfig falls back to the defaults for unknown or invalid values', () => {
  const config = normalizeConfig({ area: 'NO1', currency: 'USD', poll_frequency: 'abc' });
  assert.equal(config.area, DEFAULT_CONFIG.area);
  assert.equal(config.currency, DEFAULT_CONFIG.currency);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});
