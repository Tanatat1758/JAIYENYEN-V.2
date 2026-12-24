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

test('validates login (email or username) and register (email-only, 8-char min) identifiers', () => {
  assert.equal(validateAuthIdentifier('user@example.com', '12345678', 'register').ok, true);
  assert.equal(validateAuthIdentifier('user@example.com', '1234567', 'register').ok, false);
  const badEmail = validateAuthIdentifier('not-email', '12345678', 'register');
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.error.includes('อีเมล์'), false);
  assert.equal(badEmail.error.includes('อีเมล'), true);

  // Login accepts email or valid username (register remains email-only)
  const userLogin = validateAuthIdentifier('myusername', 'secret', 'login');
  assert.equal(userLogin.ok, true);
  assert.equal(userLogin.kind, 'username');
  assert.equal(validateAuthIdentifier('bad user', 'secret', 'login').ok, false);
  assert.equal(validateAuthIdentifier('ab', 'secret', 'login').ok, false);
  assert.equal(validateAuthIdentifier('me@example.com', '123456', 'login').ok, true);
  assert.equal(validateAuthIdentifier('me@example.com', '', 'login').ok, false);
});
