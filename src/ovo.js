// -----------------------------------------------------------------------------
// OVO Energy cloud client (UK supplier).
//
// Same endpoints as the Home Assistant integration (python-ovoenergy): a login
// that returns session cookies, a bootstrap call that lists the account, and a
// daily usage call. The figures are daily: they land a day or two late.
//
// Credentials are only sent to OVO, and never logged.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'ovo' });

const LOGIN_URL = 'https://my.ovoenergy.com/api/v2/auth/login';
const BOOTSTRAP_URL = 'https://smartpaymapi.ovoenergy.com/first-login/api/bootstrap';
const USAGE_URL = 'https://smartpaymapi.ovoenergy.com/usage/api/daily';

export const FUELS = ['electricity', 'gas'];

const TIMEOUT_MS = 15_000;
// Two devices poll in the same minute: one set of requests serves both.
const USAGE_CACHE_MS = 60_000;
// OVO publishes with a delay: look back this many days for the last figure.
const LOOKBACK_DAYS = 4;

let session = { cookie: null, accountId: null, usage: null, usageAt: 0 };

/** Forget the login, the account and the cached usage (config change, tests). */
export function resetSession() {
  session = { cookie: null, accountId: null, usage: null, usageAt: 0 };
}

/** Account id found so far (null before the first successful call). */
export function currentAccountId() {
  return session.accountId;
}

async function login({ username, password }) {
  if (!username || !password) {
    throw new Error('OVO Energy: username and password are required');
  }
  const response = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, rememberMe: true }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`OVO Energy login failed (HTTP ${response.status})`);
  }
  const cookies = response.headers.getSetCookie?.() ?? [];
  session.cookie = cookies.map((c) => c.split(';')[0]).join('; ');
  logger.debug('OVO login OK');
}

// GET a JSON document with the session cookie; log in again once on a 401/403.
async function getJson(url, config) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (!session.cookie) {
      await login(config);
    }
    const response = await fetch(url, {
      headers: { Cookie: session.cookie, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) {
      session.cookie = null;
      continue;
    }
    if (!response.ok) {
      throw new Error(`OVO Energy HTTP ${response.status}`);
    }
    return response.json();
  }
  throw new Error('OVO Energy: the session was refused, check the username and password');
}

/** Pick the account id out of the bootstrap document. */
export function parseAccountId(body) {
  const candidates = [
    body?.accountId,
    body?.selectedAccount?.accountId,
    body?.accounts?.[0]?.accountId,
    body?.accountInfo?.[0]?.accountId,
  ];
  const id = candidates.find((value) => value !== undefined && value !== null && value !== '');
  return id === undefined ? null : String(id);
}

/** The account to read: the configured one, else the first of the login. */
export async function getAccountId(config) {
  if (config.account_id) {
    session.accountId = config.account_id;
    return session.accountId;
  }
  if (!session.accountId) {
    session.accountId = parseAccountId(await getJson(BOOTSTRAP_URL, config));
    if (!session.accountId) {
      throw new Error('OVO Energy: no account found, fill in the account number');
    }
  }
  return session.accountId;
}

/**
 * Last reading of one fuel in a daily usage document, or null.
 * @returns {{ consumption: number, cost: number | null, currency: string,
 *   start: string | null, end: string | null } | null}
 */
export function parseUsage(body, fuel) {
  const entries = body?.[fuel]?.data;
  if (!Array.isArray(entries)) {
    return null;
  }
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i];
    if (entry?.consumption === null || entry?.consumption === undefined) {
      continue;
    }
    const consumption = Number(entry.consumption);
    if (!Number.isFinite(consumption)) {
      continue;
    }
    const cost = Number(entry.cost?.amount);
    return {
      consumption,
      cost: Number.isFinite(cost) ? cost : null,
      currency: entry.cost?.currencyUnit ?? 'GBP',
      start: entry.interval?.start ?? null,
      end: entry.interval?.end ?? null,
    };
  }
  return null;
}

const isoDay = (date) => date.toISOString().slice(0, 10);

/**
 * Latest daily reading of each fuel: `{ electricity, gas }`, null for a fuel
 * the account has no figure for.
 */
export async function fetchUsage(config, { force = false } = {}) {
  if (!force && session.usage && Date.now() - session.usageAt < USAGE_CACHE_MS) {
    return session.usage;
  }
  const accountId = await getAccountId(config);
  const usage = { electricity: null, gas: null };
  for (let back = 0; back < LOOKBACK_DAYS; back += 1) {
    const day = isoDay(new Date(Date.now() - back * 86_400_000));
    const body = await getJson(`${USAGE_URL}/${encodeURIComponent(accountId)}?date=${day}`, config);
    for (const fuel of FUELS) {
      usage[fuel] ??= parseUsage(body, fuel);
    }
    if (FUELS.every((fuel) => usage[fuel])) {
      break;
    }
  }
  session.usage = usage;
  session.usageAt = Date.now();
  return usage;
}
