import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the identifiers and coerces the interval', () => {
  const config = normalizeConfig({
    username: ' me@example.com ',
    account_id: ' 12 ',
    poll_frequency: '600',
  });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.account_id, '12');
  assert.equal(config.poll_frequency, 600);
});
