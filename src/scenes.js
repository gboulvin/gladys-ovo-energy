// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Throwing fails this action
// only. Outputs are scalars declared in the manifest, or the core drops them.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshAll } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the latest figures from OVO now, instead of waiting for the poll.
  async refresh_usage(gladys, { config }) {
    logger.info('Scene action refresh_usage');
    const { electricity, gas } = await refreshAll(gladys, config);
    return {
      electricity_kwh: electricity?.consumption ?? 0,
      electricity_cost: electricity?.cost ?? 0,
      gas_kwh: gas?.consumption ?? 0,
      gas_cost: gas?.cost ?? 0,
      has_data: Boolean(electricity || gas),
    };
  },
};
