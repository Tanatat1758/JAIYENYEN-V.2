import test from 'node:test';
import assert from 'node:assert/strict';
import { decryptWorkspace, encryptWorkspace, isEncryptedEnvelope } from './crypto';
import { createEmptyWorkspace } from './workspace';

test('encrypts and decrypts workspace roundtrip using Web Crypto AES-GCM + PBKDF2', async () => {
  const ws = createEmptyWorkspace();
  ws.checkIns['2026-12-20'] = { dateKey: '2026-12-20', level: 4, note: 'วันนี้เบาขึ้น', updatedAt: 123 };

  const envelope = await encryptWorkspace(ws, 'secret1234');
  assert.equal(isEncryptedEnvelope(envelope), true);
  assert.equal(envelope.ciphertext.includes('วันนี้เบาขึ้น'), false);

  const restored = await decryptWorkspace(envelope, 'secret1234');
  assert.equal(restored.checkIns['2026-12-20']?.note, 'วันนี้เบาขึ้น');
});

test('rejects wrong passphrase and corrupted envelope while keeping legacy 4-7 char compat', async () => {
  const ws = createEmptyWorkspace();
  const envelope = await encryptWorkspace(ws, 'right-pass');

  await assert.rejects(() => decryptWorkspace(envelope, 'wrong-pass'), /รหัสผ่านไม่ถูกต้อง/);
  await assert.rejects(() => decryptWorkspace({ broken: true }, 'right-pass'), /ไม่ถูกต้อง/);

  const legacyEnv = await encryptWorkspace(ws, '123456');
  assert.equal(isEncryptedEnvelope(legacyEnv), true);
  await assert.rejects(() => encryptWorkspace(ws, '123'), /4 ตัวอักษร/);
});
