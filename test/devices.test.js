import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  NEW_USAGE_DATA_TRIGGER,
  buildDiscoveredDevices,
  createPoller,
  findFuelByDevice,
  resetSeen,
} from '../src/devices/index.js';
import { resetSession } from '../src/ovo.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { USAGE_SUMMARY_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import manifest from '../gladys-assistant-integration.json' with { type: 'json' };

const realFetch = globalThis.fetch;
const config = normalizeConfig({ username: 'me@example.com', password: 'pw', account_id: '42' });

let reading = 3;
function usageBody() {
  const data = [
    { consumption: reading, cost: { amount: '1.1' }, interval: { end: `d${reading}` } },
  ];
  return { electricity: { data }, gas: { data } };
}

beforeEach(() => {
  resetSession();
  resetSeen();
  reading = 3;
  globalThis.fetch = async (url) =>
    String(url).includes('/auth/login')
      ? new Response('{}', { status: 200, headers: { 'Set-Cookie': 'sid=1' } })
      : new Response(JSON.stringify(usageBody()), { status: 200 });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const gladys = createFakeGladys();
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const device of devices) {
    assert.ok(device.external_id.includes('42'), 'built from the account id');
    for (const f of device.features) {
      assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('the poller publishes the readings and honors the refresh interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const [electricity] = await buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, electricity, config), true);
  assert.deepEqual(
    gladys.fake.states.map((s) => s.state),
    [3, 1.1],
  );
  assert.equal(await poll(gladys, electricity, config), false, 'not due yet');
  t.mock.timers.tick(1_800_000);
  assert.equal(await poll(gladys, electricity, config), true);
});

test('the poller ignores a device that is not an OVO one', async () => {
  const gladys = createFakeGladys();
  await buildDiscoveredDevices(gladys, config);
  assert.equal(findFuelByDevice(gladys, { external_id: 'other' }), undefined);
  assert.equal(await createPoller()(gladys, { external_id: 'other' }, config), false);
});

test('new_usage_data fires on a new reading only, not on the first read nor a repeat', async () => {
  const gladys = createFakeGladys();
  await buildDiscoveredDevices(gladys, config);
  const refresh = () => SCENE_ACTIONS.refresh_usage(gladys, { fields: {}, config });
  await refresh();
  await refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);
  reading = 4;
  await refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2, 'one per fuel');
  const trigger = manifest.scene_triggers.find((x) => x.key === NEW_USAGE_DATA_TRIGGER);
  const declared = [...trigger.fields, ...trigger.variables].map((x) => x.key);
  for (const [key, value] of Object.entries(gladys.fake.sceneEvents[0].data)) {
    assert.ok(declared.includes(key), `data.${key} must be declared`);
    assert.ok(value === null || typeof value !== 'object');
  }
  assert.equal(gladys.fake.sceneEvents[0].data.fuel, 'electricity');
});

test('refresh_usage returns only declared outputs', async () => {
  const gladys = createFakeGladys();
  await buildDiscoveredDevices(gladys, config);
  const outputs = await SCENE_ACTIONS.refresh_usage(gladys, { fields: {}, config });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(outputs.electricity_kwh, 3);
  assert.equal(outputs.has_data, true);
});

test('the widget content is valid, bound to published features, and refreshes on tap', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[USAGE_SUMMARY_WIDGET];
  const before = await widget.get(gladys, { config });
  assert.deepEqual(validateWidgetContent(before), [], 'not connected yet: a text');

  const devices = await buildDiscoveredDevices(gladys, config);
  const content = await widget.get(gladys, { config });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(devices.flatMap((d) => d.features.map((f) => f.external_id)));
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 4);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature));
  }
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(toast.en && toast.en.length <= 200);
  assert.equal(gladys.fake.states.length > 0, true);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
