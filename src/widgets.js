// -----------------------------------------------------------------------------
// Dashboard widget: the last daily consumption and cost of each fuel.
// The tiles are device-bound (live, no TTL needed); the content is declarative.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { featureIds, refreshAll } from './devices/index.js';
import { currentAccountId } from './ovo.js';

const logger = createLogger({ name: 'widgets' });

export const USAGE_SUMMARY_WIDGET = 'usage_summary';
const ACTIONS = { REFRESH: 'refresh' };

const TEXT = {
  notConnected: {
    en: 'Not connected to OVO Energy yet: fill in your account in the configuration.',
    fr: 'Pas encore connecté à OVO Energy : renseignez votre compte dans la configuration.',
    de: 'Noch nicht mit OVO Energy verbunden: Konto in der Konfiguration eintragen.',
    es: 'Aún sin conexión con OVO Energy: indica tu cuenta en la configuración.',
  },
};

export const WIDGETS = {
  [USAGE_SUMMARY_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${USAGE_SUMMARY_WIDGET}`);
      if (!currentAccountId()) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: TEXT.notConnected }] };
      }
      const electricity = featureIds(gladys, 'electricity');
      const gas = featureIds(gladys, 'gas');
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Electricity', fr: 'Électricité', de: 'Strom', es: 'Electricidad' },
            icon: 'zap',
            device_feature: electricity.consumption,
          },
          {
            type: 'value',
            label: {
              en: 'Electricity cost',
              fr: 'Coût électricité',
              de: 'Stromkosten',
              es: 'Coste electricidad',
            },
            icon: 'credit-card',
            device_feature: electricity.cost,
          },
          {
            type: 'value',
            label: { en: 'Gas', fr: 'Gaz', de: 'Gas', es: 'Gas' },
            icon: 'flame',
            device_feature: gas.consumption,
          },
          {
            type: 'value',
            label: { en: 'Gas cost', fr: 'Coût gaz', de: 'Gaskosten', es: 'Coste gas' },
            icon: 'credit-card',
            device_feature: gas.cost,
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${USAGE_SUMMARY_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshAll(gladys, config);
        return {
          en: 'Usage refreshed.',
          fr: 'Consommation rafraîchie.',
          de: 'Verbrauch aktualisiert.',
          es: 'Consumo actualizado.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config or connection change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
