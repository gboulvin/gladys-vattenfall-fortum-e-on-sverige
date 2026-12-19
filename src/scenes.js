// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// returned object holds the declared `outputs` (scalars only). Throwing fails
// this action only. Never fire a scene event from here: a scene bound to it
// would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import {
  cheapestWindow,
  clearPriceCache,
  currentInterval,
  loadPrices,
  summarize,
  swedishTime,
} from './spotPrice.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Re-read the prices bypassing the cache and expose the result to the scene.
  async refresh_prices(gladys, { config, fetchImpl, now = new Date() }) {
    logger.info('Scene action refresh_prices');
    clearPriceCache();
    const { today } = await loadPrices(config, { fetchImpl, now });
    const current = currentInterval(today, now);
    const summary = summarize(today);
    if (!current || !summary) {
      throw new Error('No price published for the current time');
    }
    return {
      price: current.price,
      average_price: summary.average,
      is_cheap: current.price < summary.average,
    };
  },

  // Find when to run an appliance: the cheapest run of `hours` hours still to
  // come (today, and tomorrow once published).
  async find_cheapest_window(gladys, { fields, config, fetchImpl, now = new Date() }) {
    logger.info(`Scene action find_cheapest_window <- ${fields.hours} h`);
    const { today, tomorrow } = await loadPrices(config, { fetchImpl, now });
    const window = cheapestWindow([...today, ...tomorrow], Number(fields.hours) || 1, now);
    if (!window) {
      return { found: false };
    }
    return {
      found: true,
      start: swedishTime(window.start),
      starts_in_minutes: Math.max(0, Math.round((window.start - now) / 60_000)),
      average_price: window.average,
    };
  },
};
