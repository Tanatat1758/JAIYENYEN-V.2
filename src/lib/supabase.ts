import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { EncryptedEnvelope } from '../types';
import { isEncryptedEnvelope } from './crypto';

const DEFAULT_SUPABASE_URL = 'https://cqoszlzoosqkdowmckgp.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_4KLlEYGYp1h8jrh_NVAJzA_7VRBowSu';

const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
const supabaseUrl = metaEnv?.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
const supabaseKey =
  metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const ENCRYPTED_TABLE = 'encrypted_workspaces';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let cachedClientPromise: Promise<SupabaseClient> | null = null;

export async function getSupabase(): Promise<SupabaseClient> {
  if (!cachedClientPromise) {
    cachedClientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(supabaseUrl, supabaseKey, {
        auth: {
          flowType: 'pkce',
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    );
  }
  return cachedClientPromise;
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function validateUsername(raw: string): { ok: boolean; username: string; error: string } {
  const username = raw.trim();
  if (!username) return { ok: true, username: '', error: '' };
  if (username.includes('@')) {
    return { ok: false, username, error: 'ชื่อผู้ใช้ไม่ควรมีเครื่องหมาย @' };
  }
  if (/\s/.test(username)) {
    return { ok: false, username, error: 'ชื่อผู้ใช้ห้ามมีช่องว่าง' };
  }
  if (username.length < 3 || username.length > 40) {
    return { ok: false, username, error: 'ชื่อผู้ใช้ต้องมีความยาว 3 ถึง 40 ตัวอักษร' };
  }
  return { ok: true, username, error: '' };
}

export function validateAuthIdentifier(
  rawIdentifier: string,
  password: string,
  mode: 'login' | 'register'
): {
  ok: boolean;
  kind: 'email' | 'username';
  identifier: string;
  email: string;
  error: string;
} {
  const id = rawIdentifier.trim();
  if (mode === 'register') {
    const email = id.toLowerCase();
    if (!email) return { ok: false, kind: 'email', identifier: '', email: '', error: 'กรุณากรอกอีเมล' };
    if (!EMAIL_RE.test(email)) {
      return { ok: false, kind: 'email', identifier: email, email, error: 'รูปแบบอีเมลไม่ถูกต้อง' };
    }
    if (password.length < 8) {
      return { ok: false, kind: 'email', identifier: email, email, error: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' };
    }
    return { ok: true, kind: 'email', identifier: email, email, error: '' };
  }

  if (!id) {
    return { ok: false, kind: 'email', identifier: '', email: '', error: 'กรุณากรอกอีเมลหรือชื่อผู้ใช้' };
  }
  if (!password) {
    return { ok: false, kind: 'email', identifier: id, email: '', error: 'กรุณากรอกรหัสผ่าน' };
  }

  if (id.includes('@')) {
    const email = id.toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return { ok: false, kind: 'email', identifier: email, email, error: 'รูปแบบอีเมลไม่ถูกต้อง' };
    }
    return { ok: true, kind: 'email', identifier: email, email, error: '' };
  }

  if (/\s/.test(id) || id.length < 3 || id.length > 40) {
    return {
      ok: false,
      kind: 'username',
      identifier: id,
      email: '',
      error: 'ชื่อผู้ใช้ต้องยาว 3–40 ตัวอักษรและไม่มีช่องว่าง',
    };
  }
  return { ok: true, kind: 'username', identifier: id, email: '', error: '' };
}

export function isOAuthOnlyUser(user: User | null): boolean {
  if (!user) return false;
  const providers = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : [];
  if (providers.includes('email')) return false;
  if (providers.includes('google')) return true;
  return user.app_metadata?.provider === 'google';
}

export function getDisplayName(user: User | null): string {
  if (!user) return '';
  const metaName =
    typeof user.user_metadata?.username === 'string'
      ? user.user_metadata.username
      : typeof user.user_metadata?.display_name === 'string'
        ? user.user_metadata.display_name
        : typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name
          : typeof user.user_metadata?.name === 'string'
            ? user.user_metadata.name
            : '';
  if (metaName.trim()) return metaName.trim();
  if (user.email) return user.email.split('@')[0];
  return 'บัญชีของคุณ';
}

export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid_credentials')) {
    return 'อีเมล ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง';
  }
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) {
    return 'การเข้าสู่ระบบด้วย Google ยังไม่ได้เปิดใช้งานในระบบ กรุณาใช้อีเมลหรือให้ผู้ดูแลเปิดใช้งานผู้ให้บริการ Google';
  }
  if (m.includes('email not confirmed')) {
    return 'บัญชีนี้ยังรอการยืนยันอีเมล กรุณาตรวจสอบกล่องข้อความของคุณก่อนเข้าสู่ระบบ';
  }
  if (m.includes('already registered') || m.includes('user already exists')) {
    return 'อีเมลนี้มีบัญชีอยู่แล้ว ลองสลับไปที่หน้าเข้าสู่ระบบได้เลย';
  }
  if (m.includes('password should be at least')) {
    return 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
  }
  if (m.includes('rate limit') || m.includes('too many requests')) {
    return 'ลองทำรายการถี่เกินไป กรุณารอสักครู่แล้วลองใหม่';
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
  }
  return 'ไม่สามารถดำเนินการได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
}

export function friendlySyncError(message: string, code = ''): string {
  const m = message.toLowerCase();
  const c = code.toUpperCase();
  if (c === '42P01' || c === 'PGRST205' || m.includes('could not find the table')) {
    return 'ระบบซิงค์ยังไม่พร้อมใช้งานในขณะนี้ แต่คุณยังใช้งานและบันทึกในเครื่องได้ตามปกติ';
  }
  if (m.includes('jwt') || m.includes('not authenticated')) {
    return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง';
  }
  if (m.includes('row-level security') || c === '42501') {
    return 'ไม่สามารถเข้าถึงข้อมูลบัญชีนี้ได้ กรุณาเข้าสู่ระบบใหม่อีกครั้ง';
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'เชื่อมต่อไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
  }
  return 'ซิงค์ข้อมูลไม่สำเร็จชั่วคราว กรุณาลองใหม่อีกครั้ง';
}

export function isInEmbeddedFrame(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle(): Promise<void> {
  const sb = await getSupabase();
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    throw new Error(friendlyAuthError(error.message));
  }
}

export async function resolveLoginEmail(
  identifier: string,
  kind: 'email' | 'username'
): Promise<string | null> {
  if (kind === 'email') return identifier.trim().toLowerCase();
  const sb = await getSupabase();
  const { data, error } = await sb.rpc('resolve_login_email', {
    p_username: normalizeUsername(identifier),
  });
  if (error) {
    const m = error.message.toLowerCase();
    const c = (error.code || '').toUpperCase();
    if (c === 'PGRST202' || c === '42883' || m.includes('could not find the function')) {
      throw new Error('ระบบค้นหาชื่อผู้ใช้ยังไม่พร้อม กรุณาใช้อีเมลเข้าสู่ระบบแทน');
    }
    throw new Error('ไม่สามารถตรวจสอบชื่อผู้ใช้ได้ กรุณาใช้อีเมลเข้าสู่ระบบแทน');
  }
  if (typeof data === 'string' && EMAIL_RE.test(data.trim())) {
    return data.trim().toLowerCase();
  }
  return null;
}

export async function upsertUserProfile(
  userId: string,
  username: string,
  email: string
): Promise<{ ok: boolean; duplicate?: boolean }> {
  const checked = validateUsername(username);
  if (!checked.ok || !checked.username) return { ok: true };
  try {
    const sb = await getSupabase();
    const { error } = await sb.from('user_profiles').upsert(
      {
        user_id: userId,
        username_lower: normalizeUsername(checked.username),
        username_display: checked.username,
        auth_email: email.trim().toLowerCase(),
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      return (error.code || '') === '23505' ? { ok: false, duplicate: true } : { ok: false };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function fetchCloudEnvelope(
  userId: string
): Promise<{ exists: boolean; envelope: EncryptedEnvelope | null; updatedAt: string | null }> {
  const sb = await getSupabase();
  const { data, error } = await sb
    .from(ENCRYPTED_TABLE)
    .select('payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(friendlySyncError(error.message, error.code));
  if (!data) return { exists: false, envelope: null, updatedAt: null };
  if (!isEncryptedEnvelope(data.payload)) {
    throw new Error('พบข้อมูลในบัญชีแต่รูปแบบการเข้ารหัสไม่รองรับ');
  }
  return {
    exists: true,
    envelope: data.payload,
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : null,
  };
}

export async function saveCloudEnvelope(userId: string, envelope: EncryptedEnvelope): Promise<void> {
  const sb = await getSupabase();
  // Strip local-only updatedAt field from the JSON envelope so schema stays spotless
  const payload = {
    version: envelope.version,
    alg: envelope.alg,
    kdf: envelope.kdf,
    iterations: envelope.iterations,
    salt: envelope.salt,
    iv: envelope.iv,
    ciphertext: envelope.ciphertext,
  };
  const { error } = await sb
    .from(ENCRYPTED_TABLE)
    .upsert({ user_id: userId, payload, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(friendlySyncError(error.message, error.code));
}

export async function deleteCloudEnvelope(userId: string): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.from(ENCRYPTED_TABLE).delete().eq('user_id', userId);
  if (error) throw new Error(friendlySyncError(error.message, error.code));
}

export async function deleteUserAccount(): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.rpc('delete_user_account');
  if (error) {
    const m = error.message.toLowerCase();
    const c = (error.code || '').toUpperCase();
    if (c === 'PGRST202' || c === '42883' || m.includes('could not find the function')) {
      throw new Error('ระบบลบบัญชีถาวรยังไม่พร้อมในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ');
    }
    throw new Error(friendlySyncError(error.message, error.code));
  }
}
