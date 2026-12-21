import type { EncryptedEnvelope, SlowWorkspace, StorageMode, UserPrefs } from '../types';
import { DEFAULT_PREFS } from './constants';
import { isEncryptedEnvelope } from './crypto';
import { createEmptyWorkspace, sanitizeWorkspace } from './workspace';

const PREFS_KEY = 'jaiyenyen_prefs_v3';
const MODE_KEY = 'jaiyenyen_storage_mode_v3';
const LOCAL_WS_KEY = 'jaiyenyen_local_ws_v3';
const ENCRYPTED_KEY = 'jaiyenyen_encrypted_vault_v3';

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      reduceMotion: Boolean(parsed.reduceMotion),
      ambientEffects: Boolean(parsed.ambientEffects),
      soundEnabled: Boolean(parsed.soundEnabled),
      darkMode: Boolean(parsed.darkMode),
      largeText: Boolean(parsed.largeText),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): boolean {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function loadStorageMode(): StorageMode {
  try {
    const val = localStorage.getItem(MODE_KEY);
    if (val === 'encrypted' || val === 'local' || val === 'memory') return val;
    return 'memory';
  } catch {
    return 'memory';
  }
}

export function saveStorageMode(mode: StorageMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Ignore storage denial gracefully
  }
}

export function loadLocalWorkspace(): SlowWorkspace {
  try {
    const raw = localStorage.getItem(LOCAL_WS_KEY);
    if (!raw) return createEmptyWorkspace();
    return sanitizeWorkspace(JSON.parse(raw));
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveLocalWorkspace(ws: SlowWorkspace): boolean {
  try {
    localStorage.setItem(LOCAL_WS_KEY, JSON.stringify(sanitizeWorkspace(ws)));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalWorkspace(): void {
  try {
    localStorage.removeItem(LOCAL_WS_KEY);
  } catch {
    // ignore
  }
}

export function loadEncryptedEnvelope(): EncryptedEnvelope | null {
  try {
    const raw = localStorage.getItem(ENCRYPTED_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isEncryptedEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveEncryptedEnvelope(envelope: EncryptedEnvelope): boolean {
  try {
    localStorage.setItem(ENCRYPTED_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function clearEncryptedEnvelope(): void {
  try {
    localStorage.removeItem(ENCRYPTED_KEY);
  } catch {
    // ignore
  }
}

export function clearAllPersistedData(): void {
  clearLocalWorkspace();
  clearEncryptedEnvelope();
  saveStorageMode('memory');
}
