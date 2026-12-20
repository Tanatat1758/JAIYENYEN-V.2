import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAuthIdentifier, validateUsername } from './supabase';

test('validates usernames cleanly without spaces or @', () => {
  assert.equal(validateUsername('').ok, true);
  assert.equal(validateUsername('jaiyen_user').ok, true);
  assert.equal(validateUsername('ab').ok, false);
  assert.equal(validateUsername('bad user').ok, false);
  assert.equal(validateUsername('a@b.com').ok, false);
});

test('validates login and register identifiers with consistent Thai อีเมล spelling', () => {
  assert.equal(validateAuthIdentifier('user@example.com', '123456', 'register').ok, true);
  const badEmail = validateAuthIdentifier('not-email', '123456', 'register');
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.error.includes('อีเมล์'), false);
  assert.equal(badEmail.error.includes('อีเมล'), true);

  assert.equal(validateAuthIdentifier('myusername', 'secret', 'login').kind, 'username');
  assert.equal(validateAuthIdentifier('me@example.com', 'secret', 'login').kind, 'email');
});
