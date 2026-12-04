import assert from 'node:assert/strict';
import {
  isDiscordSessionStartLimitError,
  parseSessionLimitResetAt,
} from '../discordGatewaySession.js';

{
  const err = new Error(
    'Not enough sessions remaining to spawn 1 shards; only 0 remaining; resets at 2026-11-21T10:25:20.792Z',
  );
  assert.equal(isDiscordSessionStartLimitError(err), true);
  assert.equal(
    parseSessionLimitResetAt(err)?.toISOString(),
    '2026-11-21T10:25:20.792Z',
  );
}

{
  const err = new Error('An invalid token was provided.');
  assert.equal(isDiscordSessionStartLimitError(err), false);
  assert.equal(parseSessionLimitResetAt(err), null);
}

console.log('discordGatewaySession.test.ts: ok');
