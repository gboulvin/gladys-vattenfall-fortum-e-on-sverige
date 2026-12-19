// -----------------------------------------------------------------------------
// Device type: SPOT PRICE
// One virtual device per integration: the electricity spot price of the chosen
// Swedish bidding area (SE1 to SE4). Read-only sensors refreshed by polling.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { currentInterval, loadPrices, summarize } from '../spotPrice.js';

const DEVICE_TYPE = 'spot-price';
const logger = createLogger({ name: DEVICE_TYPE });

// The platform id MUST stay stable: the area is a config value, not part of the
// id, so switching area keeps the device, its history and its dashboards.
const PLATFORM_DEVICE_ID = 'elprisetjustnu-spot';

// Scene triggers fired by this device (declared in the manifest).
export const PRICE_CHANGED_TRIGGER = 'price_changed';
export const CHEAPEST_PERIOD_TRIGGER = 'cheapest_period_started';

const FEATURE = {
  CURRENT: 'current-price',
  AVERAGE: 'average-price',
  MIN: 'min-price',
  MAX: 'max-price',
};

// Last interval a trigger was fired for, so a poll repeated within the same
// interval fires nothing. The first read after a start only records it: a
// restart must not look like a price change.
let lastIntervalStart = null;

export function resetTriggerState() {
  lastIntervalStart = null;
}

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  // Prices can be negative at night in a windy week: keep a wide range.
  min: -100,
  max: 100,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const spotPrice = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_CHANGED_TRIGGER, CHEAPEST_PERIOD_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const suffix = `${config.currency ?? 'SEK'}/kWh`;
    return {
      name: `Spot price ${config.area ?? 'SE3'}`,
      external_id: ids.device,
      // Gladys polls once a minute at most; the user's own interval is applied
      // by the poll dispatcher (createPoller in ./index.js).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.CURRENT, `Current price (${suffix})`),
        priceFeature(ids, FEATURE.AVERAGE, `Average today (${suffix})`),
        priceFeature(ids, FEATURE.MIN, `Lowest today (${suffix})`),
        priceFeature(ids, FEATURE.MAX, `Highest today (${suffix})`),
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config, fetchImpl, now }) {
      logger.info('Action test_connection -> live request to the provider');
      const { area, currency, today } = await loadPrices(config, { fetchImpl, now });
      const current = currentInterval(today, now);
      if (!current) {
        throw new Error('No price for the current time');
      }
      return {
        en: `Price provider OK: ${current.price} ${currency}/kWh now in ${area}.`,
        fr: `Fournisseur de prix OK : ${current.price} ${currency}/kWh actuellement en ${area}.`,
        de: `Preisanbieter OK: derzeit ${current.price} ${currency}/kWh in ${area}.`,
        es: `Proveedor de precios OK: ${current.price} ${currency}/kWh ahora en ${area}.`,
      };
    },
  },

  async onPoll(gladys, config, { fetchImpl, now = new Date() } = {}) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const { area, today } = await loadPrices(config, { fetchImpl, now });
    const current = currentInterval(today, now);
    const summary = summarize(today);
    if (!current || !summary) {
      throw new Error('No price published for the current time');
    }
    logger.info(`Read: ${current.price} (${area})`);

    await gladys.publishStates([
      { device_feature_external_id: ids.feature(FEATURE.CURRENT), state: current.price },
      { device_feature_external_id: ids.feature(FEATURE.AVERAGE), state: summary.average },
      { device_feature_external_id: ids.feature(FEATURE.MIN), state: summary.min.price },
      { device_feature_external_id: ids.feature(FEATURE.MAX), state: summary.max.price },
    ]);

    const start = current.start.getTime();
    if (lastIntervalStart !== null && lastIntervalStart !== start) {
      const data = { area, price: current.price, average: summary.average };
      await gladys.publishSceneEvent(PRICE_CHANGED_TRIGGER, data);
      if (summary.min.start.getTime() === start) {
        await gladys.publishSceneEvent(CHEAPEST_PERIOD_TRIGGER, data);
      }
    }
    lastIntervalStart = start;
  },
};
