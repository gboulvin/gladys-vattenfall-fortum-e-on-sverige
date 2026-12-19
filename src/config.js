// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// `gladys-assistant-integration.json`. This module provides the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

import { AREAS, CURRENCIES } from './spotPrice.js';

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  area: 'SE3', // Stockholm, the most populated bidding area
  currency: 'SEK',
  // Seconds between two reads. Prices change every 15 minutes to an hour:
  // Gladys polls at most once a minute, slower intervals skip polls.
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    area: AREAS.includes(raw.area) ? raw.area : DEFAULT_CONFIG.area,
    currency: CURRENCIES.includes(raw.currency) ? raw.currency : DEFAULT_CONFIG.currency,
    poll_frequency: Number.isFinite(poll) ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
