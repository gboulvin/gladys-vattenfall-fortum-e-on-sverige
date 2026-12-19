// -----------------------------------------------------------------------------
// Dashboard widget: the spot price at a glance. Declared in the manifest
// `widgets` field, registered by index.js with `gladys.onWidgetGet`.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { spotPrice } from './devices/spotPrice.js';
import {
  clearPriceCache,
  currentInterval,
  loadPrices,
  summarize,
  swedishTime,
} from './spotPrice.js';

const logger = createLogger({ name: 'widgets' });

export const SPOT_PRICES_WIDGET = 'spot_prices';
const ACTIONS = { REFRESH: 'refresh' };

// A live tile references a feature by its external_id: read it from the
// discovery payload, so the widget and the device never disagree.
function currentPriceFeature(gladys, config) {
  const device = spotPrice.buildDevice(gladys, config);
  return device.features.find((f) => f.category === DEVICE_FEATURE_CATEGORIES.CURRENCY).external_id;
}

export const WIDGETS = {
  [SPOT_PRICES_WIDGET]: {
    async get(gladys, { config, fetchImpl, now = new Date() }) {
      logger.debug(`onWidgetGet <- ${SPOT_PRICES_WIDGET}`);
      const components = [
        {
          type: 'value',
          label: {
            en: `Spot price ${config.area}`,
            fr: `Prix spot ${config.area}`,
            de: `Spotpreis ${config.area}`,
            es: `Precio spot ${config.area}`,
          },
          icon: 'zap',
          device_feature: currentPriceFeature(gladys, config),
        },
      ];
      try {
        const { today, currency } = await loadPrices(config, { fetchImpl, now });
        const current = currentInterval(today, now);
        const summary = summarize(today);
        if (summary) {
          const unit = `${currency}/kWh`;
          components.push({
            type: 'status',
            items: [
              {
                label: { en: 'Level', fr: 'Niveau', de: 'Niveau', es: 'Nivel' },
                icon: 'trending-up',
                ...levelOf(current, summary),
              },
              {
                label: {
                  en: 'Average today',
                  fr: 'Moyenne du jour',
                  de: 'Tagesmittel',
                  es: 'Media de hoy',
                },
                icon: 'activity',
                value: `${summary.average} ${unit}`,
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: { en: 'Cheapest', fr: 'Le moins cher', de: 'Günstigste', es: 'Más barato' },
                icon: 'arrow-down',
                value: `${swedishTime(summary.min.start)} · ${summary.min.price} ${unit}`,
                color: WIDGET_COLORS.SUCCESS,
              },
              {
                label: { en: 'Most expensive', fr: 'Le plus cher', de: 'Teuerste', es: 'Más caro' },
                icon: 'arrow-up',
                value: `${swedishTime(summary.max.start)} · ${summary.max.price} ${unit}`,
                color: WIDGET_COLORS.DANGER,
              },
            ],
          });
        }
      } catch (err) {
        // The live tile still works from the device state: show the failure
        // as a row instead of failing the whole widget.
        logger.warn(`Widget could not load the prices: ${err.message}`);
        components.push({
          type: 'status',
          items: [
            {
              label: { en: 'Provider', fr: 'Fournisseur', de: 'Anbieter', es: 'Proveedor' },
              icon: 'wifi',
              value: {
                en: 'Unreachable',
                fr: 'Injoignable',
                de: 'Nicht erreichbar',
                es: 'Inaccesible',
              },
              color: WIDGET_COLORS.DANGER,
            },
          ],
        });
      }
      components.push({
        type: 'button',
        label: {
          en: 'Refresh prices',
          fr: 'Actualiser les prix',
          de: 'Preise aktualisieren',
          es: 'Actualizar precios',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // Prices change at most every 15 minutes.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, fetchImpl, now }) {
      logger.info(`onWidgetAction <- ${SPOT_PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        clearPriceCache();
        await loadPrices(config, { fetchImpl, now });
        return {
          en: 'Prices refreshed.',
          fr: 'Prix actualisés.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

// Compare the current price to the day's average: ±15% reads as cheap/expensive.
function levelOf(current, summary) {
  if (!current) {
    return { value: '–', color: WIDGET_COLORS.NEUTRAL };
  }
  if (current.price <= summary.average * 0.85) {
    return {
      value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
      color: WIDGET_COLORS.SUCCESS,
    };
  }
  if (current.price >= summary.average * 1.15) {
    return {
      value: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
      color: WIDGET_COLORS.DANGER,
    };
  }
  return {
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
    color: WIDGET_COLORS.WARNING,
  };
}

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
