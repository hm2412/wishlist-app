import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAuthError, canRetryAsSignIn } from '../src/data/authErrors.js';

const query = '?error=server_error&error_code=identity_already_exists&error_description=Identity+is+already+linked+to+another+user';

test('reads the error from the query string', () => {
  assert.deepEqual(parseAuthError(query, ''), { code: 'identity_already_exists', description: 'Identity is already linked to another user' });
});

test('reads the error from the hash', () => {
  const hash = '#error=server_error&error_code=identity_already_exists&error_description=Identity+is+already+linked+to+another+user&sb=';
  assert.equal(parseAuthError('', hash).code, 'identity_already_exists');
});

test('ignores normal addresses and route hashes', () => {
  assert.equal(parseAuthError('', ''), null);
  assert.equal(parseAuthError('?code=abc', '#/s/some-token'), null);
});

test('retries as a sign-in once, and only for "already exists" errors', () => {
  const err = { code: 'identity_already_exists' };
  assert.equal(canRetryAsSignIn(err, null), true);
  assert.equal(canRetryAsSignIn(err, '1'), false);
  assert.equal(canRetryAsSignIn({ code: 'access_denied' }, null), false);
  assert.equal(canRetryAsSignIn(null, null), false);
});
