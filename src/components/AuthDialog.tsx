import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Lock, LogOut, Trash2, Unlock, X } from 'lucide-react';
import {
  deleteCloudEnvelope,
  deleteUserAccount,
  friendlyAuthError,
  getDisplayName,
  getSupabase,
  resolveLoginEmail,
  upsertUserProfile,
  validateAuthIdentifier,
  validateUsername,
} from '../lib/supabase';

export type CloudSyncState = 'signed_out' | 'locked' | 'syncing' | 'synced' | 'error';

interface AuthDialogProps {
  open: boolean;
  user: User | null;
  cloudState: CloudSyncState;
  cloudError: string;
  needsUnlock: boolean;
  hasLocalData: boolean;
  onClose: () => void;
  onSignedIn: (user: User, password: string, isNewAccount: boolean) => Promise<{
    needsOldPassword?: boolean;
  }>;
  onUnlockWithPassword: (password: string) => Promise<void>;
  onResetCloudVault: () => Promise<void>;
  onSignedOut: () => void;
  onNotify: (msg: string, tone?: 'default' | 'error') => void;
}

export function AuthDialog({
  open,
  user,
  cloudState,
  cloudError,
  needsUnlock,
  hasLocalData,
  onClose,
  onSignedIn,
  onUnlockWithPassword,
  onResetCloudVault,
  onSignedOut,
  onNotify,
}: AuthDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [unlockPass, setUnlockPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmResetVault, setConfirmResetVault] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrorMsg('');
      setInfoMsg('');
      setConfirmDelete(false);
      setConfirmResetVault(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const check = validateAuthIdentifier(identifier, password, 'login');
    if (!check.ok) {
      setErrorMsg(check.error);
      return;
    }
    setBusy(true);
    try {
      const email = await resolveLoginEmail(check.identifier, check.kind);
      if (!email) {
        setErrorMsg('อีเมล ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง');
        return;
      }
      const sb = getSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        setErrorMsg(friendlyAuthError(error?.message || ''));
        return;
      }
      const displayMeta = getDisplayName(data.user);
      if (displayMeta && data.user.email && data.user.user_metadata?.username) {
        await upsertUserProfile(data.user.id, displayMeta, data.user.email);
      }
      const result = await onSignedIn(data.user, password, false);
      setPassword('');
      if (!result.needsOldPassword) {
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const check = validateAuthIdentifier(identifier, password, 'register');
    if (!check.ok) {
      setErrorMsg(check.error);
      return;
    }
    const nameCheck = validateUsername(username);
    if (!nameCheck.ok) {
      setErrorMsg(nameCheck.error);
      return;
    }
    setBusy(true);
    try {
      if (nameCheck.username) {
        try {
          const existing = await resolveLoginEmail(nameCheck.username, 'username');
          if (existing) {
            setErrorMsg('ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาเลือกชื่ออื่น');
            return;
          }
        } catch {
          // Allow registration by email even if username lookup RPC isn't available
        }
      }

      const sb = getSupabase();
      const meta = nameCheck.username
        ? { username: nameCheck.username, display_name: nameCheck.username }
        : undefined;
      const { data, error } = await sb.auth.signUp({
        email: check.email,
        password,
        options: meta ? { data: meta } : undefined,
      });
      if (error) {
        setErrorMsg(friendlyAuthError(error.message));
        return;
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setTab('login');
        setInfoMsg('อีเมลนี้มีบัญชีอยู่แล้ว กดเข้าสู่ระบบได้เลยครับ');
        return;
      }
      if (data.session && data.user) {
        if (nameCheck.username) {
          const prof = await upsertUserProfile(data.user.id, nameCheck.username, check.email);
          if (prof.duplicate) {
            onNotify('สมัครสมาชิกสำเร็จ แต่ชื่อผู้ใช้นี้ซ้ำ จึงใช้อีเมลแทนก่อนนะครับ');
          }
        }
        await onSignedIn(data.user, password, true);
        setPassword('');
        onClose();
        return;
      }
      setTab('login');
      setPassword('');
      setInfoMsg('สร้างบัญชีแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันก่อนเข้าสู่ระบบครับ');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPass) {
      setErrorMsg('กรุณากรอกรหัสผ่านที่ใช้เข้ารหัสข้อมูล');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await onUnlockWithPassword(unlockPass);
      setUnlockPass('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'รหัสผ่านไม่ถูกต้อง');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await getSupabase().auth.signOut({ scope: 'local' });
    } catch {
      // Clear local session regardless
    } finally {
      setBusy(false);
      onSignedOut();
      onClose();
    }
  };

  const handleResetVault = async () => {
    if (!user) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await deleteCloudEnvelope(user.id);
      await onResetCloudVault();
      setConfirmResetVault(false);
      onNotify('ล้างข้อมูลเดิมบนบัญชีแล้ว พร้อมเริ่มใหม่ได้เลย');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ล้างข้อมูลไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await deleteUserAccount();
      await getSupabase().auth.signOut({ scope: 'local' });
      onSignedOut();
      onNotify('ลบบัญชีและข้อมูลทั้งหมดเรียบร้อยแล้ว');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถลบบัญชีได้');
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="jyy-dialog"
      aria-labelledby="auth-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="auth-dialog-title" className="text-lg font-semibold text-[var(--ink)]">
                {user ? 'บัญชีและการซิงค์ข้อมูล' : 'เข้าสู่ระบบ (ไม่บังคับ)'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                {user
                  ? 'ข้อมูลโหมดใจค่อยค่อยจะถูกเข้ารหัสด้วยรหัสผ่านของคุณก่อนส่งไปเก็บ'
                  : 'มีไว้สำหรับคนที่อยากเก็บข้อมูลโหมดใจค่อยค่อยข้ามเครื่องเท่านั้น ไม่สมัครก็ใช้งานได้ครบ'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างบัญชี"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--danger)]"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--accent-ink)]">
              {infoMsg}
            </div>
          )}

          {user ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-[var(--canvas)] p-4">
                <p className="text-sm font-medium text-[var(--ink)]">{getDisplayName(user)}</p>
                <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">{user.email}</p>
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  สถานะซิงค์:{' '}
                  {needsUnlock || cloudState === 'locked'
                    ? 'ล็อกอยู่ · กรอกรหัสผ่านเพื่อปลดล็อกข้อมูล'
                    : cloudState === 'syncing'
                      ? 'กำลังเข้ารหัสและบันทึก...'
                      : cloudState === 'error'
                        ? cloudError || 'เชื่อมต่อซิงค์ไม่ได้ชั่วคราว'
                        : 'เปิดใช้งานแบบเข้ารหัสแล้ว'}
                </p>
              </div>

              {(needsUnlock || cloudState === 'locked') && (
                <form onSubmit={handleUnlock} className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                    <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>ปลดล็อกข้อมูลในบัญชี</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                    กรอกรหัสผ่านของคุณ (หรือรหัสผ่านเดิมหากเคยเปลี่ยนรหัสผ่านภายนอก) เพื่อถอดรหัสข้อมูลที่บันทึกไว้
                  </p>
                  <input
                    type="password"
                    value={unlockPass}
                    onChange={(e) => setUnlockPass(e.target.value)}
                    placeholder="รหัสผ่านสำหรับปลดล็อก"
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={busy || !unlockPass}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      {busy ? 'กำลังปลดล็อก...' : 'ปลดล็อกข้อมูล'}
                    </button>
                    {!confirmResetVault ? (
                      <button
                        type="button"
                        onClick={() => setConfirmResetVault(true)}
                        className="min-h-[40px] rounded-xl border border-[var(--line)] px-3.5 text-xs text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
                      >
                        จำรหัสผ่านเดิมไม่ได้
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleResetVault}
                        className="min-h-[40px] rounded-xl bg-[var(--danger)] px-3.5 text-xs font-medium text-white cursor-pointer"
                      >
                        ยืนยันล้างข้อมูลเก่าในบัญชี
                      </button>
                    )}
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  ออกจากระบบ
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ลบบัญชีถาวร
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs text-[var(--ink-muted)] hover:underline cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDeleteAccount}
                      className="min-h-[36px] rounded-xl bg-[var(--danger)] px-3 text-xs font-medium text-white cursor-pointer"
                    >
                      {busy ? 'กำลังลบ...' : 'ยืนยันลบบัญชี'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-soft)] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`min-h-[38px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    tab === 'login'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`min-h-[38px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    tab === 'register'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  สร้างบัญชีใหม่
                </button>
              </div>

              <form onSubmit={tab === 'login' ? handleLogin : handleRegister} className="space-y-3.5">
                <div>
                  <label htmlFor="auth-identifier" className="mb-1 block text-xs font-medium text-[var(--ink)]">
                    {tab === 'login' ? 'อีเมลหรือชื่อผู้ใช้' : 'อีเมล'}
                  </label>
                  <input
                    id="auth-identifier"
                    type={tab === 'login' ? 'text' : 'email'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={tab === 'login' ? 'you@example.com หรือชื่อผู้ใช้' : 'you@example.com'}
                    autoComplete={tab === 'login' ? 'username' : 'email'}
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                </div>

                {tab === 'register' && (
                  <div>
                    <label htmlFor="auth-username" className="mb-1 block text-xs font-medium text-[var(--ink)]">
                      ชื่อผู้ใช้ (ไม่บังคับ)
                    </label>
                    <input
                      id="auth-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="3–40 ตัวอักษร ไม่มีช่องว่าง"
                      autoComplete="nickname"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-[var(--ink)]">
                    รหัสผ่าน
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'อย่างน้อย 6 ตัวอักษร' : 'กรอกรหัสผ่าน'}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                </div>

                <p className="text-xs leading-relaxed text-[var(--ink-subtle)]">
                  ข้อความใน <strong className="font-medium text-[var(--ink-muted)]">โหมดใจร้อนร้อน</strong> จะไม่ถูกเก็บขึ้นบัญชีเด็ดขาด ส่วนข้อมูล <strong className="font-medium text-[var(--ink-muted)]">โหมดใจค่อยค่อย</strong> จะถูกเข้ารหัสด้วยรหัสผ่านนี้ก่อนส่งเก็บ
                  {hasLocalData && tab === 'register'
                    ? ' (ข้อมูลที่คุณทำค้างไว้ในรอบนี้จะถูกนำขึ้นบัญชีให้ทันทีหลังสมัคร)'
                    : ''}
                </p>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-55 cursor-pointer"
                >
                  {busy
                    ? 'กำลังดำเนินการ...'
                    : tab === 'login'
                      ? 'เข้าสู่ระบบ'
                      : 'สร้างบัญชีและเริ่มซิงค์'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
