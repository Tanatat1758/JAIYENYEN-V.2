import type { EncryptedEnvelope, SlowWorkspace } from '../types';
import { fromCloudPayload, toCloudPayload } from './cloudSchema';

export const KDF_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

function getSubtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) {
    throw new Error('เบราว์เซอร์นี้ไม่รองรับการเข้ารหัสข้อมูล');
  }
  return c.subtle;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const enc = new TextEncoder();
  const keyMaterial = await subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const saltBuf = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBuf,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  return (
    e.version === 1 &&
    e.alg === 'AES-GCM' &&
    e.kdf === 'PBKDF2-SHA256' &&
    typeof e.iterations === 'number' &&
    Number.isInteger(e.iterations) &&
    e.iterations >= 100_000 &&
    e.iterations <= 1_000_000 &&
    typeof e.salt === 'string' &&
    e.salt.length > 0 &&
    typeof e.iv === 'string' &&
    e.iv.length > 0 &&
    typeof e.ciphertext === 'string' &&
    e.ciphertext.length > 0
  );
}

/** Encrypts in the exact jaiyenyen-studio schemaVersion 1 format compatible with existing Supabase accounts */
export async function encryptWorkspace(
  workspace: SlowWorkspace,
  passphrase: string
): Promise<EncryptedEnvelope> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('กรุณาตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร');
  }
  const subtle = getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(passphrase, salt, KDF_ITERATIONS, 'encrypt');
  const encoded = new TextEncoder().encode(JSON.stringify(toCloudPayload(workspace)));
  const cipherBuffer = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    version: 1,
    alg: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: KDF_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    updatedAt: new Date().toISOString(),
  };
}

export async function decryptWorkspace(
  envelope: unknown,
  passphrase: string
): Promise<SlowWorkspace> {
  if (!passphrase) {
    throw new Error('กรุณากรอกรหัสผ่านเพื่อปลดล็อกข้อมูล');
  }
  if (!isEncryptedEnvelope(envelope)) {
    throw new Error('ไฟล์หรือข้อมูลที่เข้ารหัสไม่ถูกต้อง');
  }
  let salt: Uint8Array;
  let iv: Uint8Array;
  let ciphertext: Uint8Array;
  try {
    salt = base64ToBytes(envelope.salt);
    iv = base64ToBytes(envelope.iv);
    ciphertext = base64ToBytes(envelope.ciphertext);
  } catch {
    throw new Error('ข้อมูลที่เข้ารหัสไม่สมบูรณ์');
  }
  if (salt.length < 8 || iv.length !== IV_BYTES || ciphertext.length === 0) {
    throw new Error('ข้อมูลที่เข้ารหัสไม่สมบูรณ์');
  }
  const key = await deriveAesKey(passphrase, salt, envelope.iterations, 'decrypt');
  const ivBuf = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer;
  const ctBuf = ciphertext.buffer.slice(
    ciphertext.byteOffset,
    ciphertext.byteOffset + ciphertext.byteLength
  ) as ArrayBuffer;

  let plainBuffer: ArrayBuffer;
  try {
    plainBuffer = await getSubtle().decrypt({ name: 'AES-GCM', iv: ivBuf }, key, ctBuf);
  } catch {
    throw new Error('รหัสผ่านไม่ถูกต้อง หรือข้อมูลถูกเข้ารหัสด้วยรหัสผ่านเดิม');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(plainBuffer));
  } catch {
    throw new Error('ไม่สามารถอ่านข้อมูลที่ถอดรหัสแล้วได้');
  }
  return fromCloudPayload(parsed);
}
