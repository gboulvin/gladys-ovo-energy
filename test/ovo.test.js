import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  FUELS,
  currentAccountId,
  fetchUsage,
  getAccountId,
  parseAccountId,
  parseUsage,
  resetSession,
} from '../src/ovo.js';

const realFetch = globalThis.fetch;
const config = { username: 'me@example.com', password: 'secret', account_id: '' };

const usageBody = {
  electricity: {
    data: [
      { consumption: 1.5, cost: { amount: '0.4', currencyUnit: 'GBP' }, interval: { end: 'e1' } },
      { consumption: 3.25, cost: { amount: '0.9', currencyUnit: 'GBP' }, interval: { end: 'e2' } },
      { consumption: null, cost: null },
    ],
  },
  gas: { data: [] },
};

// A fake OVO: records the calls, answers login, bootstrap and usage.
function mockOvo(overrides = {}) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const answer = (status, body, headers = {}) =>
      new Response(JSON.stringify(body), { status, headers });
    if (String(url).includes('/auth/login')) {
      return overrides.login?.() ?? answer(200, {}, { 'Set-Cookie': 'sid=abc; Path=/' });
    }
    if (String(url).includes('/bootstrap')) {
      return answer(200, { accounts: [{ accountId: 42 }] });
    }
    return overrides.usage?.(String(url)) ?? answer(200, usageBody);
  };
  return calls;
}

beforeEach(() => resetSession());
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('parseUsage takes the last reading that has a consumption', () => {
  assert.deepEqual(parseUsage(usageBody, 'electricity'), {
    consumption: 3.25,
    cost: 0.9,
    currency: 'GBP',
    start: null,
    end: 'e2',
  });
});

test('parseUsage returns null without data, and a null cost without a cost', () => {
  assert.equal(parseUsage(usageBody, 'gas'), null);
  assert.equal(parseUsage({}, 'gas'), null);
  assert.equal(parseUsage({ gas: { data: [{ consumption: 2 }] } }, 'gas').cost, null);
});

test('parseAccountId reads the known bootstrap shapes', () => {
  assert.equal(parseAccountId({ accounts: [{ accountId: 7 }] }), '7');
  assert.equal(parseAccountId({ accountInfo: [{ accountId: 'A' }] }), 'A');
  assert.equal(parseAccountId({}), null);
});

test('the account id comes from the config when filled in, with no request', async () => {
  const calls = mockOvo();
  assert.equal(await getAccountId({ ...config, account_id: '99' }), '99');
  assert.equal(calls.length, 0);
});

test('login sends the credentials to OVO only, then the cookie is reused', async () => {
  const calls = mockOvo();
  assert.equal(await getAccountId(config), '42');
  assert.equal(currentAccountId(), '42');
  assert.match(calls[0].url, /^https:\/\/my\.ovoenergy\.com\//);
  assert.deepEqual(JSON.parse(calls[0].init.body).username, 'me@example.com');
  assert.equal(calls[1].init.headers.Cookie, 'sid=abc');
});

test('a refused login fails without leaking the password', async () => {
  mockOvo({ login: () => new Response('no', { status: 401 }) });
  await assert.rejects(getAccountId(config), (err) => {
    assert.match(err.message, /login failed \(HTTP 401\)/);
    assert.ok(!err.message.includes('secret'));
    return true;
  });
});

test('missing credentials fail before any request', async () => {
  const calls = mockOvo();
  await assert.rejects(getAccountId({ username: '', password: '', account_id: '' }), /required/);
  assert.equal(calls.length, 0);
});

test('fetchUsage looks back until both fuels are found, and caches for a minute', async () => {
  const calls = mockOvo();
  const usage = await fetchUsage(config);
  assert.equal(usage.electricity.consumption, 3.25);
  assert.equal(usage.gas, null);
  const usageCalls = calls.filter((c) => c.url.includes('/usage/api/daily/42?date='));
  assert.equal(usageCalls.length, 4, 'gas never found: every look-back day is asked');
  const before = calls.length;
  await fetchUsage(config);
  assert.equal(calls.length, before, 'cached');
  await fetchUsage(config, { force: true });
  assert.ok(calls.length > before, 'force bypasses the cache');
});

test('an expired session logs in again once', async () => {
  let first = true;
  const calls = mockOvo({
    usage: () => {
      if (first) {
        first = false;
        return new Response('', { status: 401 });
      }
      return new Response(
        JSON.stringify({ electricity: usageBody.electricity, gas: usageBody.electricity }),
      );
    },
  });
  const usage = await fetchUsage({ ...config, account_id: '5' });
  assert.ok(usage.gas);
  assert.equal(calls.filter((c) => c.url.includes('/auth/login')).length, 2);
});

test('FUELS lists electricity and gas', () => {
  assert.deepEqual(FUELS, ['electricity', 'gas']);
});
