import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Lock, LogOut, Trash2, Unlock, X } from 'lucide-react';
import {
  deleteCloudEnvelope,
  deleteUserAccount,
  friendlyAuthError,
  getDisplayName,
  getSupabase,
  isInEmbeddedFrame,
  isOAuthOnlyUser,
  resolveLoginEmail,
  signInWithGoogle,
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
  hasRemoteVault: boolean;
  hasLocalData: boolean;
  onClose: () => void;
  onSignedIn: (user: User, password: string, isNewAccount: boolean) => Promise<{
    needsOldPassword?: boolean;
  }>;
  onUnlockWithPassword: (password: string) => Promise<void>;
  onResetCloudVault: () => Promise<void>;
  onSignedOut: () => void;
  onNotify: (msg: string, tone?: 'default' | 'error') => void;
  onOpenPrivacy?: () => void;
}

export function AuthDialog({
  open,
  user,
  cloudState,
  cloudError,
  needsUnlock,
  hasRemoteVault,
  hasLocalData,
  onClose,
  onSignedIn,
  onUnlockWithPassword,
  onResetCloudVault,
  onSignedOut,
  onNotify,
  onOpenPrivacy,
}: AuthDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [unlockPass, setUnlockPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmResetVault, setConfirmResetVault] = useState(false);
  const [showIframeHint, setShowIframeHint] = useState(false);
  const inIframe = typeof window !== 'undefined' ? isInEmbeddedFrame() : false;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrorMsg('');
      setInfoMsg('');
      setResetMode(false);
      setConfirmDelete(false);
      setConfirmResetVault(false);
      setShowIframeHint(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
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
      const sb = await getSupabase();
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
      const sb = await getSupabase();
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
        setInfoMsg('อีเมลนี้มีบัญชีอยู่แล้ว กดเข้าสู่ระบบได้เลย');
        return;
      }
      if (data.session && data.user) {
        if (nameCheck.username) {
          const prof = await upsertUserProfile(data.user.id, nameCheck.username, check.email);
          if (prof.duplicate) {
            onNotify('สมัครสมาชิกสำเร็จ แต่ชื่อผู้ใช้นี้ซ้ำ จึงใช้อีเมลแทนก่อน');
          }
        }
        await onSignedIn(data.user, password, true);
        setPassword('');
        onClose();
        return;
      }
      setTab('login');
      setPassword('');
      setInfoMsg('สร้างบัญชีแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันก่อนเข้าสู่ระบบ');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const trimmed = resetEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg('กรุณากรอกอีเมลที่ใช้สมัครสมาชิกให้ถูกต้อง');
      return;
    }
    setBusy(true);
    try {
      const sb = await getSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(trimmed, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setErrorMsg(friendlyAuthError(error.message));
        return;
      }
      setInfoMsg('ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว (หากไม่พบ ลองตรวจในโฟลเดอร์อีเมลขยะ)');
      setResetEmail('');
      setResetMode(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ส่งอีเมลรีเซ็ตรหัสผ่านไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (inIframe) {
      setShowIframeHint(true);
      return;
    }
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองอีกครั้ง');
      setBusy(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPass) {
      setErrorMsg('กรุณากรอกรหัสผ่านที่ใช้เข้ารหัสข้อมูล');
      return;
    }
    const isCreatingNewGoogleVault = Boolean(user && isOAuthOnlyUser(user) && !hasRemoteVault);
    if (isCreatingNewGoogleVault && unlockPass.length < 8) {
      setErrorMsg('รหัสผ่านสำหรับเข้ารหัสต้องมีอย่างน้อย 8 ตัวอักษร');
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
      const sb = await getSupabase();
      await sb.auth.signOut({ scope: 'local' });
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
      const sb = await getSupabase();
      await sb.auth.signOut({ scope: 'local' });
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
        <div className="jyy-dialog-panel rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 pb-6 sm:p-6">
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

              {(needsUnlock || cloudState === 'locked') && (() => {
                const isNewGoogleVault = isOAuthOnlyUser(user) && !hasRemoteVault;
                return (
                  <form onSubmit={handleUnlock} className="space-y-3 rounded-2xl border border-[var(--line)] p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                      <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <span>
                        {isNewGoogleVault
                          ? 'ตั้งรหัสผ่านสำหรับเข้ารหัสข้อมูล'
                          : 'ปลดล็อกข้อมูลในบัญชี'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                      {isNewGoogleVault
                        ? 'เนื่องจากเข้าสู่ระบบด้วย Google กรุณาตั้งรหัสผ่านแยกอย่างน้อย 8 ตัวอักษร เพื่อเข้ารหัสข้อมูลโหมดใจค่อยค่อยในเบราว์เซอร์ก่อนส่งเก็บ (หากลืมจะไม่สามารถเปิดอ่านข้อมูลเดิมได้)'
                        : 'กรอกรหัสผ่านสำหรับเข้ารหัสข้อมูลของคุณ (หรือรหัสผ่านเดิมหากเคยเปลี่ยนรหัสผ่านภายนอก) เพื่อถอดรหัสข้อมูลที่บันทึกไว้'}
                    </p>
                    <input
                      type="password"
                      value={unlockPass}
                      onChange={(e) => setUnlockPass(e.target.value)}
                      placeholder={
                        isNewGoogleVault
                          ? 'ตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร'
                          : 'รหัสผ่านสำหรับปลดล็อก'
                      }
                      autoComplete={isNewGoogleVault ? 'new-password' : 'current-password'}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy || !unlockPass}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] disabled:opacity-50 cursor-pointer"
                      >
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        {busy
                          ? 'กำลังดำเนินการ...'
                          : isNewGoogleVault
                            ? 'บันทึกและเริ่มซิงค์'
                            : 'ปลดล็อกข้อมูล'}
                      </button>
                      {hasRemoteVault && (!confirmResetVault ? (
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
                          className="min-h-[40px] rounded-xl bg-[var(--danger)] px-3.5 text-xs font-medium text-[var(--danger-fg)] cursor-pointer"
                        >
                          ยืนยันล้างข้อมูลเก่าในบัญชี
                        </button>
                      ))}
                    </div>
                  </form>
                );
              })()}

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
                      className="min-h-[36px] rounded-xl bg-[var(--danger)] px-3 text-xs font-medium text-[var(--danger-fg)] cursor-pointer"
                    >
                      {busy ? 'กำลังลบ...' : 'ยืนยันลบบัญชี'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-5">
              {resetMode ? (
                <form onSubmit={handlePasswordReset} className="space-y-3.5">
                  <div>
                    <label htmlFor="auth-reset-email" className="mb-1 block text-xs font-medium text-[var(--ink)]">
                      อีเมลที่ใช้สมัครบัญชี
                    </label>
                    <input
                      id="auth-reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ink-subtle)]">
                    หมายเหตุ: ข้อมูลโหมดใจค่อยค่อยที่บันทึกไว้เดิมถูกเข้ารหัสด้วยรหัสผ่านเก่า หลังรีเซ็ตแล้วจะยังต้องใช้รหัสผ่านเก่าเพื่อเปิดอ่านข้อมูลเดิม (หรือเลือก “จำรหัสผ่านเดิมไม่ได้” เพื่อล้างแล้วเริ่มใหม่ได้)
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 cursor-pointer"
                  >
                    {busy ? 'กำลังส่งลิงก์...' : 'ส่งลิงก์ตั้งรหัสผ่านใหม่'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="w-full min-h-[38px] text-xs font-medium text-[var(--ink-muted)] hover:underline cursor-pointer"
                  >
                    กลับไปหน้าเข้าสู่ระบบ
                  </button>
                </form>
              ) : (
                <>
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
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--ink)]">
                          รหัสผ่าน
                        </label>
                        {tab === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              setResetEmail(identifier.includes('@') ? identifier.trim() : '');
                              setErrorMsg('');
                              setInfoMsg('');
                              setResetMode(true);
                            }}
                            className="text-xs text-[var(--ink-subtle)] hover:text-[var(--accent)] hover:underline cursor-pointer"
                          >
                            ลืมรหัสผ่าน?
                          </button>
                        )}
                      </div>
                      <input
                        id="auth-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={tab === 'register' ? 'อย่างน้อย 8 ตัวอักษร' : 'กรอกรหัสผ่าน'}
                        autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--ink-subtle)]">
                      ข้อความใน <strong className="font-medium text-[var(--ink-muted)]">โหมดใจร้อนร้อน</strong> จะไม่ถูกเก็บขึ้นบัญชี (ยกเว้นก้าวถัดไปที่คุณเลือกส่งเข้าโหมดใจค่อยค่อยเอง) ส่วนข้อมูล <strong className="font-medium text-[var(--ink-muted)]">โหมดใจค่อยค่อย</strong> จะถูกเข้ารหัสด้วยรหัสผ่านนี้ก่อนส่งเก็บ
                      {hasLocalData && tab === 'register'
                        ? ' (ข้อมูลที่คุณทำค้างไว้ในรอบนี้จะถูกนำขึ้นบัญชีให้ทันทีหลังสมัคร)'
                        : ''}
                      {onOpenPrivacy && (
                        <>
                          {' '}
                          <button
                            type="button"
                            onClick={onOpenPrivacy}
                            className="underline underline-offset-2 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            ประกาศความเป็นส่วนตัว
                          </button>
                        </>
                      )}
                    </p>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 cursor-pointer"
                    >
                      {busy
                        ? 'กำลังดำเนินการ...'
                        : tab === 'login'
                          ? 'เข้าสู่ระบบ'
                          : 'สร้างบัญชีและเริ่มซิงค์'}
                    </button>

                    <div className="relative py-1">
                      <div className="absolute inset-0 flex items-center" aria-hidden="true">
                        <div className="w-full border-t border-[var(--line)]" />
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-[var(--surface)] px-3 text-xs text-[var(--ink-subtle)]">หรือ</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleSignIn}
                      className="flex w-full min-h-[44px] items-center justify-center gap-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] disabled:opacity-55 cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                      <span>ดำเนินการต่อด้วย Google</span>
                    </button>
                    {showIframeHint && (
                      <div className="rounded-xl border border-[var(--line-strong)] bg-[var(--accent-soft)] p-3 text-xs leading-relaxed text-[var(--accent-ink)] space-y-2">
                        <p>
                          Google ไม่อนุญาตให้เปิดหน้าล็อกอินในกรอบหน้าต่างตัวอย่างนี้ เพื่อหลีกเลี่ยงหน้า 403 กรุณาเปิดเว็บในแท็บใหม่แล้วกดเข้าสู่ระบบด้วย Google จากแท็บนั้น
                        </p>
                        <a
                          href={typeof window !== 'undefined' ? window.location.href : '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                        >
                          เปิดหน้าเว็บในแท็บใหม่
                        </a>
                      </div>
                    )}
                    <p className="text-center text-[11px] leading-relaxed text-[var(--ink-subtle)]">
                      หากเข้าสู่ระบบด้วย Google ระบบจะให้ตั้งรหัสผ่านแยกสำหรับเข้ารหัสข้อมูลในขั้นถัดไป
                    </p>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
