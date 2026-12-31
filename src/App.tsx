import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AppShell } from './components/AppShell';
import { AuthDialog, type CloudSyncState } from './components/AuthDialog';
import { ConfirmDialog, type ConfirmOptions } from './components/ConfirmDialog';
import {
  ALL_ROUTES,
  INITIAL_REFLECT_DRAFT,
  ROUTE_TITLES,
  getRouteMode,
} from './lib/constants';
import { decryptWorkspace, encryptWorkspace } from './lib/crypto';
import { getTodayKey } from './lib/dates';
import { playGentleChime } from './lib/sound';
import {
  clearAllPersistedData,
  clearEncryptedEnvelope,
  clearLocalWorkspace,
  loadEncryptedEnvelope,
  loadLocalWorkspace,
  loadPrefs,
  loadStorageMode,
  saveEncryptedEnvelope,
  saveLocalWorkspace,
  savePrefs,
  saveStorageMode,
} from './lib/storage';
import {
  fetchCloudEnvelope,
  getDisplayName,
  getSupabase,
  saveCloudEnvelope,
} from './lib/supabase';
import { createEmptyWorkspace, createId, hasWorkspaceData } from './lib/workspace';
import type {
  EncryptedEnvelope,
  HotSession,
  RouteId,
  SlowWorkspace,
  StorageMode,
  TimerState,
  ToastItem,
  UserPrefs,
} from './types';
import { ChooseView } from './views/ChooseView';
import { HotViews } from './views/HotViews';
import { SlowViews } from './views/SlowViews';
import { UtilityViews } from './views/UtilityViews';

function parseHashRoute(): RouteId {
  if (typeof window === 'undefined') return 'choose';
  const raw = window.location.hash.replace(/^#/, '').trim();
  return ALL_ROUTES.includes(raw as RouteId) ? (raw as RouteId) : 'choose';
}

function createInitialHotSession(): HotSession {
  return {
    ventText: '',
    draftRaw: '',
    draftReviewed: '',
    intensityBefore: null,
    intensityAfter: null,
    reflect: { ...INITIAL_REFLECT_DRAFT },
    trash: [],
    popped: [],
    popRounds: 0,
  };
}

export function computeRemainingSeconds(endTimeMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((endTimeMs - nowMs) / 1000));
}

function useCountdownTimer(initialSec: number, soundEnabled: boolean, onComplete: () => void) {
  const [timer, setTimer] = useState<TimerState>({
    durationSec: initialSec,
    remainingSec: initialSec,
    status: 'idle',
    completedCount: 0,
  });

  const endTimeRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  useEffect(() => {
    if (timer.status !== 'running') return;
    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + timer.remainingSec * 1000;
    }
    const tick = () => {
      const target = endTimeRef.current;
      if (target === null) return;
      const nextRemaining = computeRemainingSeconds(target, Date.now());
      if (nextRemaining <= 0) {
        endTimeRef.current = null;
        playGentleChime(soundRef.current);
        window.setTimeout(() => onCompleteRef.current(), 0);
        setTimer((prev) => ({
          ...prev,
          remainingSec: 0,
          status: 'done',
          completedCount: prev.completedCount + 1,
        }));
      } else {
        setTimer((prev) =>
          prev.remainingSec === nextRemaining ? prev : { ...prev, remainingSec: nextRemaining }
        );
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [timer.status]);

  const selectDuration = useCallback((sec: number) => {
    endTimeRef.current = null;
    setTimer((prev) => ({
      ...prev,
      durationSec: sec,
      remainingSec: sec,
      status: 'idle',
    }));
  }, []);

  const toggle = useCallback(() => {
    setTimer((prev) => {
      if (prev.status === 'running') {
        const rem =
          endTimeRef.current !== null
            ? computeRemainingSeconds(endTimeRef.current, Date.now())
            : prev.remainingSec;
        endTimeRef.current = null;
        return { ...prev, remainingSec: rem, status: 'paused' };
      }
      const nextRem = prev.status === 'done' ? prev.durationSec : prev.remainingSec;
      endTimeRef.current = Date.now() + nextRem * 1000;
      return { ...prev, remainingSec: nextRem, status: 'running' };
    });
  }, []);

  const reset = useCallback(() => {
    endTimeRef.current = null;
    setTimer((prev) => ({
      ...prev,
      remainingSec: prev.durationSec,
      status: 'idle',
    }));
  }, []);

  return { timer, selectDuration, toggle, reset };
}

export default function App() {
  const [route, setRoute] = useState<RouteId>(() => parseHashRoute());
  const [prefs, setPrefs] = useState<UserPrefs>(() => loadPrefs());
  const [storageMode, setStorageMode] = useState<StorageMode>(() => loadStorageMode());
  const [encryptedEnvelope, setEncryptedEnvelope] = useState<EncryptedEnvelope | null>(() =>
    loadEncryptedEnvelope()
  );
  const [vaultPassphrase, setVaultPassphrase] = useState<string | null>(null);
  const [vaultLocked, setVaultLocked] = useState<boolean>(
    () => loadStorageMode() === 'encrypted' && loadEncryptedEnvelope() !== null
  );
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Optional Supabase cloud sync (password stays in React memory only)
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [cloudState, setCloudState] = useState<CloudSyncState>('signed_out');
  const [cloudError, setCloudError] = useState('');
  const [cloudPassword, setCloudPassword] = useState<string | null>(null);
  const [cloudEnvelope, setCloudEnvelope] = useState<EncryptedEnvelope | null>(null);

  const [workspace, setWorkspace] = useState<SlowWorkspace>(() =>
    loadStorageMode() === 'local' ? loadLocalWorkspace() : createEmptyWorkspace()
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [hotSession, setHotSession] = useState<HotSession>(() => createInitialHotSession());

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const confirmResolverRef = useRef<((accepted: boolean) => void) | null>(null);
  const encryptDebounceRef = useRef<number | null>(null);
  const encryptSeqRef = useRef(0);
  const cloudDebounceRef = useRef<number | null>(null);
  const cloudSeqRef = useRef(0);

  const notify = useCallback(
    (
      message: string,
      tone: 'default' | 'error' = 'default',
      undo?: { label: string; onUndo: () => void }
    ) => {
      const id = createId('toast');
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, tone, undoLabel: undo?.label, onUndo: undo?.onUndo },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, undo ? 5200 : 3400);
    },
    []
  );

  const askConfirm = useCallback((opts: ConfirmOptions) => {
    setConfirmState(opts);
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
    });
  }, []);

  const resolveConfirm = useCallback((accepted: boolean) => {
    setConfirmState(null);
    confirmResolverRef.current?.(accepted);
    confirmResolverRef.current = null;
  }, []);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    if (window.location.hash !== `#${next}`) {
      window.location.hash = next;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Sync hash changes (back/forward)
  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Restore existing account session or handle fresh Google OAuth redirect callback quietly
  useEffect(() => {
    let active = true;
    const isOAuthCallback = (() => {
      try {
        const search = window.location.search;
        const hash = window.location.hash;
        return (
          search.includes('code=') ||
          hash.includes('access_token=') ||
          hash.includes('refresh_token=')
        );
      } catch {
        return false;
      }
    })();
    const hasSavedAuthToken = (() => {
      try {
        return Object.keys(localStorage).some(
          (k) => k.startsWith('sb-') && k.endsWith('-auth-token')
        );
      } catch {
        return false;
      }
    })();
    if (!hasSavedAuthToken && !isOAuthCallback) return;

    let unsubscribe: (() => void) | undefined;
    let handledUserId: string | null = null;

    const handleRestoredUser = async (user: User, fromCallback: boolean) => {
      if (!active || handledUserId === user.id) return;
      handledUserId = user.id;
      setAuthUser(user);
      setCloudState('locked');
      try {
        const remote = await fetchCloudEnvelope(user.id);
        if (!active) return;
        if (remote.exists && remote.envelope) {
          setCloudEnvelope(remote.envelope);
        }
        if (fromCallback) {
          setAuthOpen(true);
          notify('เข้าสู่ระบบด้วย Google แล้ว กรุณาตั้งหรือกรอกรหัสผ่านเข้ารหัสข้อมูล');
          const cleanHash =
            window.location.hash.includes('access_token=') ||
            window.location.hash.includes('refresh_token=')
              ? '#choose'
              : window.location.hash;
          window.history.replaceState({}, document.title, window.location.pathname + cleanHash);
        }
      } catch (err) {
        if (!active) return;
        setCloudState('error');
        setCloudError(err instanceof Error ? err.message : 'เชื่อมต่อบัญชีไม่ได้ชั่วคราว');
      }
    };

    getSupabase()
      .then((sb) => {
        if (isOAuthCallback) {
          const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
            if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
              void handleRestoredUser(session.user, true);
            }
          });
          unsubscribe = () => sub.subscription.unsubscribe();
        }
        return sb.auth.getSession();
      })
      .then(({ data }) => {
        if (!active || !data.session?.user) return;
        void handleRestoredUser(data.session.user, isOAuthCallback);
      })
      .catch(() => {
        // Ignore offline errors quietly when not actively logging in
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [notify]);

  // Warn before closing tab if user has unsaved text in Hot mode
  useEffect(() => {
    const hasHotText =
      hotSession.ventText.trim().length > 0 ||
      hotSession.draftRaw.trim().length > 0 ||
      hotSession.draftReviewed.trim().length > 0 ||
      hotSession.reflect.situation.trim().length > 0 ||
      hotSession.reflect.thought.trim().length > 0 ||
      hotSession.reflect.evidenceFor.trim().length > 0 ||
      hotSession.reflect.evidenceAgainst.trim().length > 0 ||
      hotSession.reflect.balancedThought.trim().length > 0 ||
      hotSession.reflect.canControl.trim().length > 0 ||
      hotSession.reflect.cannotControl.trim().length > 0 ||
      hotSession.reflect.nextStep.trim().length > 0;
    if (!hasHotText) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hotSession]);

  // Apply theme, dark mode, large text, reduced motion, and page title
  useEffect(() => {
    const mode = getRouteMode(route);
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.dark = String(prefs.darkMode);
    document.documentElement.dataset.largeText = String(prefs.largeText);
    document.documentElement.dataset.reduce = String(prefs.reduceMotion);
    document.title = route === 'choose' ? 'ใจเย็นเย็น' : `${ROUTE_TITLES[route]} — ใจเย็นเย็น`;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const bg =
        prefs.darkMode
          ? mode === 'hot'
            ? '#1b1512'
            : mode === 'slow'
              ? '#121820'
              : '#14191f'
          : mode === 'hot'
            ? '#fbf6f0'
            : mode === 'slow'
              ? '#f2f7fc'
              : '#f7f6f2';
      metaTheme.setAttribute('content', bg);
    }
  }, [route, prefs.darkMode, prefs.largeText, prefs.reduceMotion]);

  // Clear pending debounce timers on unmount
  useEffect(() => {
    return () => {
      if (encryptDebounceRef.current) window.clearTimeout(encryptDebounceRef.current);
      if (cloudDebounceRef.current) window.clearTimeout(cloudDebounceRef.current);
    };
  }, []);

  const scheduleEncryptedPersist = useCallback(
    (nextWs: SlowWorkspace, pass: string) => {
      if (encryptDebounceRef.current) {
        window.clearTimeout(encryptDebounceRef.current);
      }
      setSaveStatus('saving');
      const seq = ++encryptSeqRef.current;
      encryptDebounceRef.current = window.setTimeout(async () => {
        try {
          const env = await encryptWorkspace(nextWs, pass);
          if (seq !== encryptSeqRef.current) return;
          const ok = saveEncryptedEnvelope(env);
          if (!ok) {
            setSaveStatus('error');
            notify('พื้นที่เก็บข้อมูลในเบราว์เซอร์เต็มหรือไม่พร้อมใช้งาน ข้อมูลรอบนี้ยังไม่ถูกบันทึกถาวร', 'error');
            return;
          }
          setEncryptedEnvelope(env);
          setSaveStatus('saved');
        } catch {
          if (seq !== encryptSeqRef.current) return;
          setSaveStatus('error');
          notify('ไม่สามารถเข้ารหัสข้อมูลเพื่อบันทึกได้', 'error');
        }
      }, 600);
    },
    [notify]
  );

  const scheduleCloudPersist = useCallback(
    (nextWs: SlowWorkspace, userId: string, pass: string) => {
      if (cloudDebounceRef.current) {
        window.clearTimeout(cloudDebounceRef.current);
      }
      setCloudState('syncing');
      setCloudError('');
      const seq = ++cloudSeqRef.current;
      cloudDebounceRef.current = window.setTimeout(async () => {
        try {
          const env = await encryptWorkspace(nextWs, pass);
          if (seq !== cloudSeqRef.current) return;
          await saveCloudEnvelope(userId, env);
          if (seq !== cloudSeqRef.current) return;
          setCloudEnvelope(env);
          setCloudState('synced');
        } catch (err) {
          if (seq !== cloudSeqRef.current) return;
          setCloudState('error');
          const msg = err instanceof Error ? err.message : 'ซิงค์ข้อมูลไม่สำเร็จ';
          setCloudError(msg);
          notify(msg, 'error');
        }
      }, 600);
    },
    [notify]
  );

  const updateWorkspace = useCallback(
    (updater: (prev: SlowWorkspace) => SlowWorkspace) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        // Never write plaintext to localStorage while signed into encrypted cloud sync
        if (authUser && cloudPassword && cloudState !== 'locked') {
          scheduleCloudPersist(next, authUser.id, cloudPassword);
          return next;
        }
        if (storageMode === 'local') {
          const ok = saveLocalWorkspace(next);
          queueMicrotask(() => {
            setSaveStatus(ok ? 'saved' : 'error');
            if (!ok) {
              notify('พื้นที่เก็บข้อมูลในเบราว์เซอร์เต็มหรือไม่พร้อมใช้งาน ข้อมูลรอบนี้ยังไม่ถูกบันทึกถาวร', 'error');
            }
          });
        } else if (storageMode === 'encrypted' && vaultPassphrase && !vaultLocked) {
          scheduleEncryptedPersist(next, vaultPassphrase);
        }
        return next;
      });
    },
    [
      authUser,
      cloudPassword,
      cloudState,
      storageMode,
      vaultPassphrase,
      vaultLocked,
      scheduleCloudPersist,
      scheduleEncryptedPersist,
      notify,
    ]
  );

  const hotTimer = useCountdownTimer(60, prefs.soundEnabled, () =>
    notify('ครบเวลาพักแล้ว ลองเช็กใจตัวเองเบาๆ ดู')
  );
  const slowTimer = useCountdownTimer(180, prefs.soundEnabled, () =>
    notify('ครบเวลาพักแล้ว กลับมาทำต่อเมื่อพร้อมได้เลย')
  );

  const handleTogglePref = (key: keyof UserPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    if (!savePrefs(next)) {
      notify('บันทึกการตั้งค่าไม่ได้ ค่านี้จะใช้เฉพาะครั้งนี้', 'error');
    }
    if (key === 'soundEnabled' && value) {
      playGentleChime(true);
    }
  };

  const handleSignedIn = async (user: User, password: string, isNewAccount: boolean) => {
    setAuthUser(user);
    setCloudError('');
    setCloudState('syncing');
    // Strictly clear unencrypted local plaintext when cloud account sync becomes active
    clearLocalWorkspace();
    try {
      const remote = await fetchCloudEnvelope(user.id);
      if (remote.exists && remote.envelope) {
        setCloudEnvelope(remote.envelope);
        try {
          const restored = await decryptWorkspace(remote.envelope, password);
          setWorkspace(restored);
          setCloudPassword(password);
          setCloudState('synced');
          notify('เข้าสู่ระบบและโหลดข้อมูลจากบัญชีแล้ว');
          return {};
        } catch {
          // Account password may have changed externally — let user unlock with old password
          setCloudPassword(null);
          setCloudState('locked');
          notify('กรอกรหัสผ่านเดิมเพื่อปลดล็อกข้อมูลที่เก็บไว้ในบัญชี');
          return { needsOldPassword: true };
        }
      }

      // No cloud vault yet: upload current in-memory workspace if non-empty
      setCloudPassword(password);
      if (hasWorkspaceData(workspace) || isNewAccount) {
        const env = await encryptWorkspace(workspace, password);
        await saveCloudEnvelope(user.id, env);
        setCloudEnvelope(env);
      }
      setCloudState('synced');
      notify(isNewAccount ? 'สร้างบัญชีและเปิดซิงค์แบบเข้ารหัสแล้ว' : 'เข้าสู่ระบบเรียบร้อยแล้ว');
      return {};
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'เชื่อมต่อซิงค์ไม่สำเร็จ';
      setCloudError(msg);
      setCloudState('error');
      setCloudPassword(password);
      notify(msg, 'error');
      return {};
    }
  };

  const handleUnlockCloud = async (pass: string) => {
    if (!authUser) return;
    let env = cloudEnvelope;
    if (!env) {
      const remote = await fetchCloudEnvelope(authUser.id);
      if (!remote.exists || !remote.envelope) {
        clearLocalWorkspace();
        setCloudPassword(pass);
        if (hasWorkspaceData(workspace)) {
          const created = await encryptWorkspace(workspace, pass);
          await saveCloudEnvelope(authUser.id, created);
          setCloudEnvelope(created);
        }
        setCloudError('');
        setCloudState('synced');
        notify('ตั้งรหัสผ่านสำหรับเข้ารหัสและเปิดซิงค์เรียบร้อยแล้ว');
        return;
      }
      env = remote.envelope;
      setCloudEnvelope(env);
    }
    const restored = await decryptWorkspace(env, pass);
    clearLocalWorkspace();
    setWorkspace(restored);
    setCloudPassword(pass);
    setCloudError('');
    setCloudState('synced');
    notify('ปลดล็อกและโหลดข้อมูลจากบัญชีแล้ว');
  };

  const handleResetCloudVault = async () => {
    setCloudEnvelope(null);
    setWorkspace(createEmptyWorkspace());
    setCloudState('synced');
  };

  const handleSignedOut = () => {
    if (cloudDebounceRef.current) window.clearTimeout(cloudDebounceRef.current);
    setAuthUser(null);
    setCloudPassword(null);
    setCloudEnvelope(null);
    setCloudError('');
    setCloudState('signed_out');
    if (storageMode !== 'local') {
      setWorkspace(createEmptyWorkspace());
    }
    notify('ออกจากระบบแล้ว');
  };

  const handleSelectMemoryMode = () => {
    if (encryptDebounceRef.current) window.clearTimeout(encryptDebounceRef.current);
    clearLocalWorkspace();
    clearEncryptedEnvelope();
    setEncryptedEnvelope(null);
    setVaultPassphrase(null);
    setVaultLocked(false);
    setStorageMode('memory');
    saveStorageMode('memory');
    setSaveStatus('idle');
    notify('เปลี่ยนเป็นโหมดความจำชั่วคราวแล้ว (ไม่บันทึกลงเครื่อง)');
  };

  const handleSelectLocalMode = () => {
    if (encryptDebounceRef.current) window.clearTimeout(encryptDebounceRef.current);
    const wsOk = saveLocalWorkspace(workspace);
    const modeOk = wsOk ? saveStorageMode('local') : false;
    if (!modeOk || !wsOk) {
      setSaveStatus('error');
      notify('ไม่สามารถบันทึกลงเบราว์เซอร์ได้ (พื้นที่อาจเต็มหรือถูกปิดกั้น) ข้อมูลรอบนี้ยังอยู่ในหน่วยความจำชั่วคราว', 'error');
      return;
    }
    clearEncryptedEnvelope();
    setEncryptedEnvelope(null);
    setVaultPassphrase(null);
    setVaultLocked(false);
    setStorageMode('local');
    setSaveStatus('saved');
    notify('เปลี่ยนเป็นเก็บในเครื่องแบบไม่ล็อกแล้ว');
  };

  const handleEnableEncrypted = async (passphrase: string) => {
    try {
      setSaveStatus('saving');
      const env = await encryptWorkspace(workspace, passphrase);
      const envOk = saveEncryptedEnvelope(env);
      const modeOk = saveStorageMode('encrypted');
      if (!envOk || !modeOk) {
        setSaveStatus('error');
        notify('ไม่สามารถบันทึกข้อมูลเข้ารหัสลงเบราว์เซอร์ได้ (พื้นที่อาจเต็มหรือถูกปิดกั้น)', 'error');
        return;
      }
      clearLocalWorkspace();
      setEncryptedEnvelope(env);
      setVaultPassphrase(passphrase);
      setVaultLocked(false);
      setStorageMode('encrypted');
      setSaveStatus('saved');
      notify('เปิดโหมดเข้ารหัสในเครื่องเรียบร้อยแล้ว');
    } catch (err) {
      setSaveStatus('error');
      notify(err instanceof Error ? err.message : 'เปิดโหมดเข้ารหัสไม่สำเร็จ', 'error');
    }
  };

  const handleUnlockEncrypted = async (passphrase: string) => {
    if (!encryptedEnvelope) return;
    try {
      const restored = await decryptWorkspace(encryptedEnvelope, passphrase);
      setWorkspace(restored);
      setVaultPassphrase(passphrase);
      setVaultLocked(false);
      setSaveStatus('saved');
      notify('ปลดล็อกข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'รหัสผ่านไม่ถูกต้อง', 'error');
    }
  };

  const handleLockVault = () => {
    if (encryptDebounceRef.current) window.clearTimeout(encryptDebounceRef.current);
    setVaultPassphrase(null);
    setVaultLocked(true);
    setWorkspace(createEmptyWorkspace());
    notify('ล็อกข้อมูลแล้ว');
  };

  const handleImportEncrypted = async (env: EncryptedEnvelope, passphrase: string) => {
    try {
      const restored = await decryptWorkspace(env, passphrase);
      const envOk = saveEncryptedEnvelope(env);
      const modeOk = saveStorageMode('encrypted');
      if (!envOk || !modeOk) {
        setSaveStatus('error');
        notify('ปลดล็อกไฟล์ได้ แต่พื้นที่เก็บข้อมูลในเบราว์เซอร์ไม่พอที่จะบันทึกถาวร', 'error');
        setWorkspace(restored);
        setVaultPassphrase(passphrase);
        setVaultLocked(false);
        return;
      }
      clearLocalWorkspace();
      setEncryptedEnvelope(env);
      setWorkspace(restored);
      setVaultPassphrase(passphrase);
      setVaultLocked(false);
      setStorageMode('encrypted');
      setSaveStatus('saved');
      notify('กู้คืนข้อมูลจากไฟล์สำรองเข้ารหัสเรียบร้อยแล้ว');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ไม่สามารถปลดล็อกไฟล์สำรองได้', 'error');
    }
  };

  const handleClearAllData = async () => {
    if (encryptDebounceRef.current) window.clearTimeout(encryptDebounceRef.current);
    if (cloudDebounceRef.current) window.clearTimeout(cloudDebounceRef.current);
    clearAllPersistedData();
    setWorkspace(createEmptyWorkspace());
    setEncryptedEnvelope(null);
    setVaultPassphrase(null);
    setVaultLocked(false);
    setStorageMode('memory');
    setSaveStatus('idle');
    notify('ล้างข้อมูลในเครื่องทั้งหมดเรียบร้อยแล้ว');
  };

  const handleClearHot = async () => {
    const ok = await askConfirm({
      title: 'ล้างพื้นที่ใจร้อนร้อนทั้งหมด?',
      text: 'ข้อความในห้องระบาย ร่างไว้ก่อน เข้าใจตัวเอง ถังพัก และแผงฟองสบู่จะถูกรีเซ็ตทันที',
      confirmLabel: 'ล้างทั้งหมด',
      danger: true,
    });
    if (!ok) return;
    setHotSession(createInitialHotSession());
    hotTimer.reset();
    notify('ล้างพื้นที่ใจร้อนร้อนเรียบร้อยแล้ว');
  };

  const handleSendNextStepToSlow = useCallback(
    (text: string) => {
      const today = getTodayKey();
      updateWorkspace((prev) => ({
        ...prev,
        goals: [
          {
            id: createId('goal'),
            title: text,
            plannedDate: today,
            category: 'personal',
            timeSlot: 'flexible',
            status: 'planned',
            note: '',
            updatedAt: Date.now(),
          },
          ...prev.goals,
        ],
      }));
      setSelectedDate(today);
      navigate('slow-schedule');
      notify(
        storageMode === 'memory' && !authUser
          ? 'เพิ่มก้าวถัดไปไว้ชั่วคราวแล้ว (หายเมื่อรีเฟรช)'
          : 'เพิ่มก้าวถัดไปในโหมดใจค่อยค่อยแล้ว'
      );
    },
    [updateWorkspace, navigate, notify, storageMode, authUser]
  );

  const accountLabel = authUser ? getDisplayName(authUser) : undefined;

  return (
    <>
      <AppShell
        route={route}
        prefs={prefs}
        accountLabel={accountLabel}
        onOpenAuth={() => setAuthOpen(true)}
        onNavigate={navigate}
      >
      {route === 'choose' && <ChooseView onNavigate={navigate} />}

      {route.startsWith('hot-') && (
        <HotViews
          route={route}
          session={hotSession}
          timer={hotTimer.timer}
          soundEnabled={prefs.soundEnabled}
          onNavigate={navigate}
          onUpdateSession={setHotSession}
          onSendNextStepToSlow={handleSendNextStepToSlow}
          onTimerSelect={hotTimer.selectDuration}
          onTimerToggle={hotTimer.toggle}
          onTimerReset={hotTimer.reset}
          onNotify={notify}
          onConfirm={askConfirm}
        />
      )}

      {route.startsWith('slow-') && (
        <SlowViews
          route={route}
          workspace={workspace}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          storageMode={storageMode}
          vaultLocked={vaultLocked}
          saveStatus={saveStatus}
          encryptedEnvelope={encryptedEnvelope}
          accountLabel={accountLabel}
          cloudState={cloudState}
          cloudError={cloudError}
          onOpenAuth={() => setAuthOpen(true)}
          timer={slowTimer.timer}
          onNavigate={navigate}
          onUpdateWorkspace={updateWorkspace}
          onTimerSelect={slowTimer.selectDuration}
          onTimerToggle={slowTimer.toggle}
          onTimerReset={slowTimer.reset}
          onSelectMemoryMode={handleSelectMemoryMode}
          onSelectLocalMode={handleSelectLocalMode}
          onEnableEncrypted={handleEnableEncrypted}
          onUnlockEncrypted={handleUnlockEncrypted}
          onLockVault={handleLockVault}
          onImportEncrypted={handleImportEncrypted}
          onClearAllData={handleClearAllData}
          onNotify={notify}
          onConfirm={askConfirm}
        />
      )}

      {(route === 'settings' || route === 'help' || route === 'about') && (
        <UtilityViews
          route={route}
          prefs={prefs}
          accountLabel={accountLabel}
          cloudState={cloudState}
          onOpenAuth={() => setAuthOpen(true)}
          onTogglePref={handleTogglePref}
          onClearHot={handleClearHot}
          onNavigate={navigate}
        />
      )}

      </AppShell>

      {/* Polite accessible toast feedback with optional Undo button */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-16 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-sm -translate-x-1/2 flex-col gap-2 no-print"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ring-1 ring-white/10 ${
              t.tone === 'error'
                ? 'bg-[var(--danger)] text-[var(--danger-fg)]'
                : 'bg-[#1f2933] text-white'
            }`}
          >
            <span className="flex-1 text-center leading-snug">{t.message}</span>
            {t.undoLabel && t.onUndo && (
              <button
                type="button"
                onClick={() => {
                  t.onUndo?.();
                  setToasts((prev) => prev.filter((item) => item.id !== t.id));
                }}
                className="shrink-0 rounded-lg bg-white/18 px-3 py-1 text-xs font-semibold text-white hover:bg-white/28 cursor-pointer"
              >
                {t.undoLabel}
              </button>
            )}
          </div>
        ))}
      </div>

      <AuthDialog
        open={authOpen}
        user={authUser}
        cloudState={cloudState}
        cloudError={cloudError}
        needsUnlock={Boolean(authUser && cloudState === 'locked')}
        hasRemoteVault={Boolean(cloudEnvelope)}
        hasLocalData={hasWorkspaceData(workspace)}
        onClose={() => setAuthOpen(false)}
        onSignedIn={handleSignedIn}
        onUnlockWithPassword={handleUnlockCloud}
        onResetCloudVault={handleResetCloudVault}
        onSignedOut={handleSignedOut}
        onNotify={notify}
        onOpenPrivacy={() => {
          setAuthOpen(false);
          navigate('about');
        }}
      />

      <ConfirmDialog options={confirmState} onResolve={resolveConfirm} />
    </>
  );
}
