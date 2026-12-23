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

test('validates email-only login and register identifiers with consistent Thai อีเมล spelling and 8-char register min', () => {
  assert.equal(validateAuthIdentifier('user@example.com', '12345678', 'register').ok, true);
  assert.equal(validateAuthIdentifier('user@example.com', '1234567', 'register').ok, false);
  const badEmail = validateAuthIdentifier('not-email', '12345678', 'register');
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.error.includes('อีเมล์'), false);
  assert.equal(badEmail.error.includes('อีเมล'), true);

  // Login is now strictly email-only (no unauthenticated resolve_login_email lookup)
  assert.equal(validateAuthIdentifier('myusername', 'secret', 'login').ok, false);
  assert.equal(validateAuthIdentifier('me@example.com', '123456', 'login').ok, true);
  assert.equal(validateAuthIdentifier('me@example.com', '', 'login').ok, false);
});
