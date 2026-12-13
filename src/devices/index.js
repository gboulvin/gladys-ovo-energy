// -----------------------------------------------------------------------------
// Devices: one per fuel (electricity, gas) of the OVO account.
//
// The external ids are built from the OVO account id (stable, given by the
// platform), never from a label: `gladys.externalIds('ovo-electricity', id)`.
// Both devices are polled by Gladys; the daily figures they publish come from
// ONE shared request (see fetchUsage in ../ovo.js).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
  createLogger,
} from '@gladysassistant/integration-sdk';
import { FUELS, currentAccountId, fetchUsage, getAccountId } from '../ovo.js';

const logger = createLogger({ name: 'devices' });

export const NEW_USAGE_DATA_TRIGGER = 'new_usage_data';
export const SCENE_TRIGGER_KEYS = [NEW_USAGE_DATA_TRIGGER];

const FEATURE = { CONSUMPTION: 'daily-consumption', COST: 'daily-cost' };

const DEVICE_NAMES = { electricity: 'OVO electricity', gas: 'OVO gas' };

const typeOf = (fuel) => `ovo-${fuel}`;

// End of the last reading already seen, per fuel. In memory: after a restart
// the first read only records it, so no trigger fires for an old figure.
const lastSeen = new Map();

/** Forget what was seen (config change, tests). */
export function resetSeen() {
  lastSeen.clear();
}

export function buildDevice(gladys, fuel, accountId) {
  const ids = gladys.externalIds(typeOf(fuel), accountId);
  return {
    name: DEVICE_NAMES[fuel],
    external_id: ids.device,
    // Gladys polls once a minute at most: the user's own interval is applied
    // by createPoller below. Both fields: the older cores need both.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Daily consumption',
        external_id: ids.feature(FEATURE.CONSUMPTION),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
        unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
        min: 0,
        max: 100000,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Daily cost',
        external_id: ids.feature(FEATURE.COST),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION_COST,
        unit: DEVICE_FEATURE_UNITS.POUND_STERLING,
        min: 0,
        max: 100000,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/** Feature external ids of a fuel, for the widget tiles. */
export function featureIds(gladys, fuel) {
  const ids = gladys.externalIds(typeOf(fuel), currentAccountId());
  return { consumption: ids.feature(FEATURE.CONSUMPTION), cost: ids.feature(FEATURE.COST) };
}

/** Discovery payload: signs in to OVO to learn the account id. */
export async function buildDiscoveredDevices(gladys, config) {
  const accountId = await getAccountId(config);
  return FUELS.map((fuel) => buildDevice(gladys, fuel, accountId));
}

/** The fuel a device belongs to, from its external_id (undefined if none). */
export function findFuelByDevice(gladys, device) {
  const accountId = currentAccountId();
  if (!accountId) {
    return undefined;
  }
  return FUELS.find(
    (fuel) => gladys.externalIds(typeOf(fuel), accountId).device === device.external_id,
  );
}

/**
 * Publish a reading, and fire `new_usage_data` when it is a new one.
 * It only reflects data read from OVO, never a received scene action's input.
 */
export async function publishReading(gladys, fuel, reading) {
  if (!reading) {
    return;
  }
  const ids = featureIds(gladys, fuel);
  const states = [{ device_feature_external_id: ids.consumption, state: reading.consumption }];
  if (reading.cost !== null) {
    states.push({ device_feature_external_id: ids.cost, state: reading.cost });
  }
  await gladys.publishStates(states);

  const marker = reading.end ?? reading.start ?? String(reading.consumption);
  const previous = lastSeen.get(fuel);
  lastSeen.set(fuel, marker);
  if (previous !== undefined && previous !== marker) {
    await gladys.publishSceneEvent(NEW_USAGE_DATA_TRIGGER, {
      fuel,
      consumption: reading.consumption,
      // null is a valid primitive: a reading without a cost.
      cost: reading.cost,
      date: reading.end ?? reading.start ?? null,
    });
  }
}

/** onPoll of one device: publish its fuel from the (cached) shared request. */
export async function pollFuel(gladys, config, fuel) {
  logger.info(`Polling ${fuel}...`);
  const usage = await fetchUsage(config);
  await publishReading(gladys, fuel, usage[fuel]);
}

/** Force a fresh read of both fuels and publish them. */
export async function refreshAll(gladys, config) {
  const usage = await fetchUsage(config, { force: true });
  for (const fuel of FUELS) {
    await publishReading(gladys, fuel, usage[fuel]);
  }
  return usage;
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 1800 s interval does not slip to 1860 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher honoring the user's `poll_frequency` (seconds)
 * by skipping the minute polls in between. Resolves `true` when the device was
 * read. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const fuel = findFuelByDevice(gladys, device);
    if (!fuel) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await pollFuel(gladys, config, fuel);
    lastReads.set(device.external_id, now);
    return true;
  };
}
