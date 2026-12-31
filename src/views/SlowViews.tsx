import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Cloud,
  Download,
  Lock,
  Plus,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { CloudSyncState } from '../components/AuthDialog';
import { CloudMascot } from '../components/Mascots';
import { ThaiDatePicker } from '../components/ThaiDatePicker';
import { TimerWidget } from '../components/TimerWidget';
import {
  CATEGORY_OPTIONS,
  ENERGY_LABELS,
  JOURNAL_PROMPTS,
  NEEDED_HINTS,
  QUICK_GOAL_PRESETS,
  REST_ACTIVITIES,
  REST_FEELINGS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  TIME_SLOT_OPTIONS,
} from '../lib/constants';
import { isEncryptedEnvelope } from '../lib/crypto';
import { addDays, formatThaiDate, getLast7Days, getTodayKey } from '../lib/dates';
import {
  buildHistoryEvents,
  createId,
  getDaySummary,
  hasJournalContent,
  hasWorkspaceData,
} from '../lib/workspace';
import type {
  EncryptedEnvelope,
  GoalCategory,
  GoalStatus,
  JournalEntry,
  RouteId,
  SlowWorkspace,
  StorageMode,
  TimeSlot,
  TimerState,
} from '../types';

interface SlowViewsProps {
  route: RouteId;
  workspace: SlowWorkspace;
  selectedDate: string;
  onChangeDate: (dateKey: string) => void;
  storageMode: StorageMode;
  vaultLocked: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  encryptedEnvelope: EncryptedEnvelope | null;
  accountLabel?: string;
  cloudState: CloudSyncState;
  cloudError: string;
  onOpenAuth: () => void;
  timer: TimerState;
  onNavigate: (route: RouteId) => void;
  onUpdateWorkspace: (updater: (prev: SlowWorkspace) => SlowWorkspace) => void;
  onTimerSelect: (sec: number) => void;
  onTimerToggle: () => void;
  onTimerReset: () => void;
  onSelectMemoryMode: () => void;
  onSelectLocalMode: () => void;
  onEnableEncrypted: (passphrase: string) => Promise<void>;
  onUnlockEncrypted: (passphrase: string) => Promise<void>;
  onLockVault: () => void;
  onImportEncrypted: (envelope: EncryptedEnvelope, passphrase: string) => Promise<void>;
  onClearAllData: () => Promise<void>;
  onNotify: (
    msg: string,
    tone?: 'default' | 'error',
    undo?: { label: string; onUndo: () => void }
  ) => void;
  onConfirm: (opts: {
    title: string;
    text: string;
    confirmLabel?: string;
    danger?: boolean;
  }) => Promise<boolean>;
}

const SLOW_TIMER_PRESETS = [
  { label: '1 นาที', sec: 60 },
  { label: '3 นาที', sec: 180 },
  { label: '5 นาที', sec: 300 },
  { label: '10 นาที', sec: 600 },
] as const;

export function SlowViews({
  route,
  workspace,
  selectedDate,
  onChangeDate,
  storageMode,
  vaultLocked,
  saveStatus,
  encryptedEnvelope,
  accountLabel,
  cloudState,
  cloudError,
  onOpenAuth,
  timer,
  onNavigate,
  onUpdateWorkspace,
  onTimerSelect,
  onTimerToggle,
  onTimerReset,
  onSelectMemoryMode,
  onSelectLocalMode,
  onEnableEncrypted,
  onUnlockEncrypted,
  onLockVault,
  onImportEncrypted,
  onClearAllData,
  onNotify,
  onConfirm,
}: SlowViewsProps) {
  // Check-in note local state
  const currentCheckIn = workspace.checkIns[selectedDate];
  const [energyNote, setEnergyNote] = useState(currentCheckIn?.note ?? '');
  const [energySavedFlash, setEnergySavedFlash] = useState(false);
  const [energyError, setEnergyError] = useState('');
  useEffect(() => {
    setEnergyNote(workspace.checkIns[selectedDate]?.note ?? '');
    setEnergyError('');
  }, [selectedDate, workspace.checkIns]);

  // Schedule form state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('personal');
  const [goalSlot, setGoalSlot] = useState<TimeSlot>('flexible');
  const [goalNote, setGoalNote] = useState('');

  // Rest pause form state (start unselected so logs aren't biased positive)
  const [restActivity, setRestActivity] = useState(REST_ACTIVITIES[0].id);
  const [restFeeling, setRestFeeling] = useState('');
  const [restNote, setRestNote] = useState('');

  // Journal form state
  const emptyJournal: JournalEntry = {
    dateKey: selectedDate,
    tried: '',
    needed: '',
    neededHints: [],
    thankSelf: '',
    freeNote: '',
    updatedAt: 0,
  };
  const [journalDraft, setJournalDraft] = useState<JournalEntry>(
    workspace.journals[selectedDate] ?? emptyJournal
  );
  useEffect(() => {
    setJournalDraft(
      workspace.journals[selectedDate] ?? {
        dateKey: selectedDate,
        tried: '',
        needed: '',
        neededHints: [],
        thankSelf: '',
        freeNote: '',
        updatedAt: 0,
      }
    );
  }, [selectedDate, workspace.journals]);

  // History filter state
  const [fromDate, setFromDate] = useState(addDays(getTodayKey(), -13));
  const [toDate, setToDate] = useState(getTodayKey());
  const [historyFilter, setHistoryFilter] = useState<'all' | 'checkin' | 'goal' | 'journal' | 'rest' | 'remembered'>('all');

  // Encrypted vault form state
  const [newPass, setNewPass] = useState('');
  const [unlockPass, setUnlockPass] = useState('');
  const [importPass, setImportPass] = useState('');
  const [importFileData, setImportFileData] = useState<EncryptedEnvelope | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);

  const summary = getDaySummary(workspace, selectedDate);
  const dayGoals = workspace.goals.filter((g) => g.plannedDate === selectedDate);

  const storageStatusLabel = accountLabel
    ? cloudState === 'locked'
      ? `บัญชี ${accountLabel} · รอปลดล็อก`
      : cloudState === 'syncing'
        ? 'กำลังเข้ารหัสและซิงค์...'
        : cloudState === 'error'
          ? 'ซิงค์ไม่ได้ชั่วคราว'
          : `ซิงค์กับบัญชี ${accountLabel}`
    : storageMode === 'encrypted'
      ? vaultLocked
        ? 'เข้ารหัสในเครื่อง · ล็อกอยู่'
        : saveStatus === 'saving'
          ? 'กำลังเข้ารหัส...'
          : 'เข้ารหัสในเครื่อง'
      : storageMode === 'local'
        ? 'เก็บในเครื่องนี้ (ไม่เข้ารหัส)'
        : 'ความจำชั่วคราว · หายเมื่อรีเฟรช';

  const savedJournal = workspace.journals[selectedDate];
  const isJournalDirty = (() => {
    const base = savedJournal ?? {
      tried: '',
      needed: '',
      neededHints: [] as string[],
      thankSelf: '',
      freeNote: '',
    };
    return (
      journalDraft.tried !== base.tried ||
      journalDraft.needed !== base.needed ||
      journalDraft.thankSelf !== base.thankSelf ||
      journalDraft.freeNote !== base.freeNote ||
      journalDraft.neededHints.join('|') !== base.neededHints.join('|')
    );
  })();

  const handleJournalDateChange = async (nextDate: string) => {
    if (nextDate === selectedDate) return;
    if (isJournalDirty) {
      const ok = await onConfirm({
        title: 'เปลี่ยนวันโดยยังไม่บันทึก?',
        text: 'ข้อความในบันทึกวันที่นี้ยังไม่ได้กดเก็บ หากเปลี่ยนวันข้อความที่แก้ไว้จะหายไป',
        confirmLabel: 'เปลี่ยนวันเลย',
        danger: true,
      });
      if (!ok) return;
    }
    onChangeDate(nextDate);
  };

  const flashEnergySaved = () => {
    setEnergySavedFlash(true);
    setEnergyError('');
    window.setTimeout(() => setEnergySavedFlash(false), 1800);
  };

  if (route === 'slow-overview') {
    return (
      <div className="animate-page-in space-y-6">
        {/* Compact greeting + Thai Buddhist Era date picker (keeps core cards above the fold!) */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <CloudMascot size="sm" className="hidden sm:block shrink-0" />
            <div>
              <h1 className="type-page-title">วันนี้ไม่ต้องทำทุกอย่าง แค่สิ่งที่พอไหว</h1>
              <p className="type-muted mt-0.5">
                {(() => {
                  const parts: string[] = [];
                  if (currentCheckIn) {
                    parts.push(`พลังระดับ ${currentCheckIn.level}/5 (${ENERGY_LABELS[currentCheckIn.level - 1]})`);
                  }
                  if (summary.goalsTotal > 0) {
                    parts.push(`ก้าวเล็กๆ ${summary.triedCount}/${summary.goalsTotal}`);
                  }
                  if (summary.hasJournal) {
                    parts.push('เขียนบันทึกแล้ว');
                  }
                  if (summary.dayRestCount > 0) {
                    parts.push(`พัก ${summary.dayRestCount} ครั้ง`);
                  }
                  return parts.length > 0
                    ? parts.join(' · ')
                    : 'เริ่มจากเช็กพลังของตัวเองเบาๆ หรือเพิ่มก้าวเล็กๆ สักหนึ่งอย่าง';
                })()}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('slow-data')}
                className="mt-1 inline-flex items-center text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
              >
                การบันทึก: {storageStatusLabel}
              </button>
            </div>
          </div>
          <div className="shrink-0">
            <ThaiDatePicker value={selectedDate} onChange={onChangeDate} />
          </div>
        </section>

        {/* Main 2-column workspace right above the fold */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-stretch">
          {/* Energy check-in card */}
          <section className="flex flex-col rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <h2 className="type-card-title">วันนี้มีพลังแค่ไหน</h2>
            <p className="type-meta mt-1">ไม่มีระดับที่ควรเป็น เลือกตามความรู้สึกตอนนี้ได้เลย</p>

            {/* Min 12px (text-xs) labels, >=44px touch targets, top-aligned numerals so all 5 align cleanly */}
            <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="ระดับพลังวันนี้">
              {([1, 2, 3, 4, 5] as const).map((lvl) => {
                const active = currentCheckIn?.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={active}
                      onClick={() => {
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          checkIns: {
                            ...prev.checkIns,
                            [selectedDate]: {
                              dateKey: selectedDate,
                              level: lvl,
                              note: energyNote.trim(),
                              updatedAt: Date.now(),
                            },
                          },
                        }));
                        flashEnergySaved();
                      }}
                    className={`flex min-h-[78px] flex-col items-center justify-start rounded-2xl border px-1 pt-3 pb-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                        : 'border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                    }`}
                  >
                    <span className="text-lg font-semibold leading-none tabular-nums">{lvl}</span>
                    <span className="mt-2 text-[12px] leading-snug">{ENERGY_LABELS[lvl - 1]}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex-1">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label htmlFor="overview-energy-note" className="block text-sm font-medium text-[var(--ink)]">
                  มีอะไรอยากบอกตัวเองไหม
                </label>
                {energySavedFlash && (
                  <span className="text-xs font-medium text-[var(--accent-ink)]" role="status">
                    บันทึกแล้ว
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  id="overview-energy-note"
                  type="text"
                  value={energyNote}
                  onChange={(e) => {
                    setEnergyNote(e.target.value);
                    if (energyError) setEnergyError('');
                  }}
                  placeholder="เช่น วันนี้นอนน้อย แต่ยังพอไหว..."
                  className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!currentCheckIn) {
                      setEnergyError('กรุณาเลือกระดับพลัง (1–5) ด้านบนก่อนบันทึกข้อความ');
                      return;
                    }
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      checkIns: {
                        ...prev.checkIns,
                        [selectedDate]: {
                          dateKey: selectedDate,
                          level: currentCheckIn.level,
                          note: energyNote.trim(),
                          updatedAt: Date.now(),
                        },
                      },
                    }));
                    flashEnergySaved();
                  }}
                  className="min-h-[44px] shrink-0 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
                >
                  บันทึก
                </button>
              </div>
              {energyError && (
                <p role="alert" className="mt-2 text-xs text-[var(--danger)]">
                  {energyError}
                </p>
              )}
            </div>
          </section>

          {/* Small steps card */}
          <section className="flex flex-col rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="type-card-title">ก้าวเล็กๆ ของวัน</h2>
                <p className="type-meta mt-1">ปรับแผนได้เสมอ ไม่ถือว่าเริ่มใหม่จากศูนย์</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('slow-schedule')}
                className="min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] cursor-pointer whitespace-nowrap"
              >
                จัดการทั้งหมด
              </button>
            </div>

            {dayGoals.length === 0 ? (
              <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--canvas)] px-5 py-8 text-center">
                <p className="text-sm font-medium text-[var(--ink)]">วันนี้ยังเป็นหน้าว่าง</p>
                <p className="type-meta mt-1">เพิ่มแค่ 1 ก้าวเล็กๆ หรือจะพักอย่างเดียวก็ได้</p>
                <button
                  type="button"
                  onClick={() => onNavigate('slow-schedule')}
                  className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  เลือกก้าวเล็กๆ
                </button>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5 flex-1">
                {dayGoals.slice(0, 4).map((g) => (
                  <li
                    key={g.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--ink)]">{g.title}</p>
                      <p className="text-xs text-[var(--ink-subtle)]">{STATUS_LABELS[g.status]}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next: GoalStatus = g.status === 'done' ? 'planned' : 'done';
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          goals: prev.goals.map((item) =>
                            item.id === g.id ? { ...item, status: next, updatedAt: Date.now() } : item
                          ),
                        }));
                      }}
                      aria-label={g.status === 'done' ? `เปลี่ยน ${g.title} เป็นตั้งใจไว้` : `ทำ ${g.title} แล้ว`}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                        g.status === 'done'
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--line-strong)] bg-[var(--surface)] text-transparent hover:text-[var(--ink-subtle)]'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (route === 'slow-schedule') {
    const addGoal = (e: React.FormEvent) => {
      e.preventDefault();
      const title = goalTitle.trim();
      if (!title) {
        onNotify('กรุณาเขียนก้าวเล็กๆ ก่อนกดเพิ่ม', 'error');
        return;
      }
      onUpdateWorkspace((prev) => ({
        ...prev,
        goals: [
          {
            id: createId('goal'),
            title,
            plannedDate: selectedDate,
            category: goalCategory,
            timeSlot: goalSlot,
            status: 'planned',
            note: goalNote.trim(),
            updatedAt: Date.now(),
          },
          ...prev.goals,
        ],
      }));
      setGoalTitle('');
      setGoalNote('');
      onNotify('เพิ่มก้าวเล็กๆ แล้ว');
    };

    return (
      <div className="animate-page-in space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="type-page-title">ค่อยๆ จัดวัน</h1>
            <p className="type-muted mt-1">ตั้งใจได้ ปรับลดได้ และข้ามได้ในวันที่แรงน้อย</p>
          </div>
          <ThaiDatePicker value={selectedDate} onChange={onChangeDate} />
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <h2 className="type-card-title mb-4">เพิ่มก้าวเล็กๆ สำหรับ {formatThaiDate(selectedDate, 'short')}</h2>
          <form onSubmit={addGoal} className="space-y-4">
            <div>
              <label htmlFor="goal-title" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                อยากลองทำอะไร
              </label>
              <div className="mb-2.5 flex flex-wrap gap-2">
                {QUICK_GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGoalTitle(preset)}
                    className="min-h-[34px] rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
              <input
                id="goal-title"
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="เช่น ดื่มน้ำ 1 แก้ว, อ่านหนังสือ 10 นาที..."
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="goal-category" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                  หมวดหมู่
                </label>
                <select
                  id="goal-category"
                  value={goalCategory}
                  onChange={(e) => setGoalCategory(e.target.value as GoalCategory)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="goal-slot" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                  ช่วงเวลาที่สะดวก
                </label>
                <select
                  id="goal-slot"
                  value={goalSlot}
                  onChange={(e) => setGoalSlot(e.target.value as TimeSlot)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {TIME_SLOT_OPTIONS.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="goal-note" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                หมายเหตุสั้นๆ (ไม่บังคับ)
              </label>
              <input
                id="goal-note"
                type="text"
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                placeholder="เช่น ทำครึ่งเดียวก็ถือว่าดีแล้ว"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มรายการ
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="type-card-title">รายการของ {formatThaiDate(selectedDate, 'short')}</h2>
          {dayGoals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] px-5 py-10 text-center">
              <p className="type-muted">ยังไม่มีรายการในวันนี้</p>
            </div>
          ) : (
            dayGoals.map((g) => {
              const catLabel = CATEGORY_OPTIONS.find(([id]) => id === g.category)?.[1] ?? '';
              const slotLabel = TIME_SLOT_OPTIONS.find(([id]) => id === g.timeSlot)?.[1] ?? '';
              return (
                <article
                  key={g.id}
                  className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between shadow-[var(--shadow-card)]"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-[var(--ink)]">{g.title}</h3>
                    <p className="type-meta mt-0.5">
                      {catLabel} · {slotLabel}
                      {g.note ? ` · ${g.note}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`สถานะของ ${g.title}`}
                      value={g.status}
                      onChange={(e) => {
                        const next = e.target.value as GoalStatus;
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          goals: prev.goals.map((item) =>
                            item.id === g.id ? { ...item, status: next, updatedAt: Date.now() } : item
                          ),
                        }));
                      }}
                      className="min-h-[38px] rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {g.status === 'postponed' && (
                      <button
                        type="button"
                        onClick={() => {
                          const tomorrow = addDays(g.plannedDate, 1);
                          onUpdateWorkspace((prev) => ({
                            ...prev,
                            goals: prev.goals.map((item) =>
                              item.id === g.id
                                ? { ...item, plannedDate: tomorrow, status: 'planned', updatedAt: Date.now() }
                                : item
                            ),
                          }));
                          onNotify(`ย้ายไปวันที่ ${formatThaiDate(tomorrow, 'short')} แล้ว`);
                        }}
                        className="min-h-[38px] rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-ink)] hover:opacity-90 cursor-pointer whitespace-nowrap"
                      >
                        ย้ายไปพรุ่งนี้
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`ลบ ${g.title}`}
                      onClick={() => {
                        const removed = g;
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          goals: prev.goals.filter((item) => item.id !== g.id),
                        }));
                        onNotify('ลบรายการแล้ว', 'default', {
                          label: 'เลิกทำ',
                          onUndo: () => {
                            onUpdateWorkspace((prev) => ({
                              ...prev,
                              goals: [removed, ...prev.goals],
                            }));
                          },
                        });
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-subtle)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    );
  }

  if (route === 'slow-pause') {
    const selectedActivity = REST_ACTIVITIES.find((a) => a.id === restActivity) ?? REST_ACTIVITIES[0];
    const elapsedSec = Math.max(0, timer.durationSec - timer.remainingSec);

    const saveRestLog = () => {
      if (!restFeeling) {
        onNotify('กรุณาเลือกความรู้สึกหลังพักก่อนบันทึก', 'error');
        return;
      }
      onUpdateWorkspace((prev) => ({
        ...prev,
        restLogs: [
          {
            id: createId('rest'),
            dateKey: getTodayKey(),
            activity: restActivity,
            durationSec: elapsedSec,
            feelingAfter: restFeeling,
            note: restNote.trim(),
            createdAt: Date.now(),
          },
          ...prev.restLogs,
        ],
      }));
      setRestNote('');
      setRestFeeling('');
      onNotify(
        elapsedSec > 0
          ? `บันทึกเวลาพัก (${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}) แล้ว`
          : 'บันทึกความรู้สึกหลังพักแล้ว'
      );
    };

    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">เวลาพักของฉัน</h1>
          <p className="type-muted mt-1">การพักไม่ใช่รางวัลที่ต้องทำงานแลก</p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7 shadow-[var(--shadow-card)]">
            <div className="mb-6">
              <label htmlFor="rest-activity" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                อยากพักแบบไหน
              </label>
              <select
                id="rest-activity"
                value={restActivity}
                onChange={(e) => setRestActivity(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                {REST_ACTIVITIES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <p className="type-meta mt-1.5">{selectedActivity.hint}</p>
            </div>

            <TimerWidget
              presets={SLOW_TIMER_PRESETS}
              timer={timer}
              onSelectDuration={onTimerSelect}
              onToggle={onTimerToggle}
              onReset={onTimerReset}
              caption={selectedActivity.hint}
            />
          </section>

          <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
            <h2 className="type-card-title">หลังพักรู้สึกอย่างไร</h2>
            <p className="type-meta">
              บันทึกลงวันที่จริง ({formatThaiDate(getTodayKey(), 'short')}) · เวลาที่พักจริง{' '}
              <span className="tabular-nums font-medium text-[var(--ink)]">
                {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
              </span>
            </p>

            <div className="space-y-2">
              {REST_FEELINGS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRestFeeling(id)}
                  aria-pressed={restFeeling === id}
                  className={`flex min-h-[42px] w-full items-center rounded-xl border px-3.5 text-left text-sm transition-colors cursor-pointer ${
                    restFeeling === id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent-ink)]'
                      : 'border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="rest-note" className="mb-1.5 block text-sm font-medium text-[var(--ink)]">
                บันทึกสั้นๆ (ไม่บังคับ)
              </label>
              <textarea
                id="rest-note"
                rows={3}
                value={restNote}
                onChange={(e) => setRestNote(e.target.value)}
                placeholder="เช่น ไหล่เบาขึ้นนิดหน่อย..."
                className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3 text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={saveRestLog}
              className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              บันทึกเวลาพัก
            </button>
          </section>
        </div>
      </div>
    );
  }

  if (route === 'slow-journal') {
    const dayRemembered = workspace.remembered.filter((m) => m.dateKey === selectedDate);

    const saveJournal = () => {
      if (!hasJournalContent(journalDraft)) {
        onNotify('เขียนสักช่อง หรือเลือกสิ่งที่ต้องการก่อนบันทึก', 'error');
        return;
      }
      onUpdateWorkspace((prev) => ({
        ...prev,
        journals: {
          ...prev.journals,
          [selectedDate]: { ...journalDraft, dateKey: selectedDate, updatedAt: Date.now() },
        },
      }));
      onNotify('เก็บบันทึกของวันนี้แล้ว');
    };

    const rememberPrompt = (key: 'tried' | 'needed' | 'thankSelf' | 'freeNote', label: string) => {
      const text = journalDraft[key].trim();
      if (!text) {
        onNotify('เขียนข้อความในช่องนี้ก่อนกดเก็บไว้จำ', 'error');
        return;
      }
      onUpdateWorkspace((prev) => ({
        ...prev,
        remembered: [
          {
            id: createId('mem'),
            dateKey: selectedDate,
            promptLabel: label,
            text,
            createdAt: Date.now(),
          },
          ...prev.remembered,
        ],
      }));
      onNotify('เก็บข้อความนี้ไว้จำแล้ว');
    };

    return (
      <div className="animate-page-in space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="type-page-title">บันทึกถึงตัวเอง</h1>
            <p className="type-muted mt-1">
              ไม่ต้องเขียนครบทุกช่อง · “เก็บบันทึกวันนี้” เก็บทั้งหน้า ส่วน “เก็บไว้จำ” หยิบประโยคสำคัญไว้ดูย้อนหลัง
            </p>
          </div>
          <ThaiDatePicker value={selectedDate} onChange={handleJournalDateChange} />
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-6">
          {JOURNAL_PROMPTS.map((p) => (
            <div key={p.key} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor={`journal-${p.key}`} className="text-sm font-medium text-[var(--ink)]">
                  {p.label}
                </label>
                <button
                  type="button"
                  onClick={() => rememberPrompt(p.key, p.label)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  เก็บไว้จำ
                </button>
              </div>
              <p className="type-meta">{p.hint}</p>

              {p.key === 'needed' && (
                <div className="flex flex-wrap gap-2 py-1">
                  {NEEDED_HINTS.map((hint) => {
                    const active = journalDraft.neededHints.includes(hint);
                    return (
                      <button
                        key={hint}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setJournalDraft((prev) => ({
                            ...prev,
                            neededHints: active
                              ? prev.neededHints.filter((h) => h !== hint)
                              : [...prev.neededHints, hint],
                          }))
                        }
                        className={`min-h-[36px] rounded-xl px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                        }`}
                      >
                        {hint}
                      </button>
                    );
                  })}
                </div>
              )}

              <textarea
                id={`journal-${p.key}`}
                rows={3}
                value={journalDraft[p.key]}
                onChange={(e) =>
                  setJournalDraft((prev) => ({ ...prev, [p.key]: e.target.value }))
                }
                placeholder="เขียนสั้นๆ ตามที่รู้สึก..."
                className="w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-[var(--ink)] leading-relaxed focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
            <span className="type-meta">บันทึกผูกกับวันที่ {formatThaiDate(selectedDate, 'short')}</span>
            <button
              type="button"
              onClick={saveJournal}
              className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              เก็บบันทึกวันนี้
            </button>
          </div>
        </section>

        {dayRemembered.length > 0 && (
          <section className="space-y-3">
            <h2 className="type-card-title">ประโยคที่เก็บไว้จำของวันนี้</h2>
            {dayRemembered.map((item) => (
              <article
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4"
              >
                <div>
                  <p className="text-xs text-[var(--ink-subtle)]">{item.promptLabel}</p>
                  <p className="mt-1 text-sm text-[var(--ink)]">{item.text}</p>
                </div>
                <button
                  type="button"
                  aria-label="ลบข้อความที่เก็บไว้จำ"
                  onClick={() => {
                    const removed = item;
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      remembered: prev.remembered.filter((m) => m.id !== item.id),
                    }));
                    onNotify('ลบประโยคที่เก็บไว้จำแล้ว', 'default', {
                      label: 'เลิกทำ',
                      onUndo: () => {
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          remembered: [removed, ...prev.remembered],
                        }));
                      },
                    });
                  }}
                  className="text-xs text-[var(--ink-subtle)] hover:text-[var(--danger)] cursor-pointer"
                >
                  ลบ
                </button>
              </article>
            ))}
          </section>
        )}
      </div>
    );
  }

  if (route === 'slow-history') {
    const events = buildHistoryEvents(workspace, fromDate, toDate);
    const filteredEvents =
      historyFilter === 'all' ? events : events.filter((e) => e.kind === historyFilter);
    const last7 = getLast7Days(toDate || getTodayKey());
    const avgEnergy = (() => {
      const vals = events
        .filter((e) => e.kind === 'checkin')
        .map((e) => workspace.checkIns[e.dateKey]?.level)
        .filter((n): n is 1 | 2 | 3 | 4 | 5 => typeof n === 'number');
      if (vals.length === 0) return '-';
      return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
    })();

    return (
      <div className="animate-page-in space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="type-page-title">มองย้อนกลับไป</h1>
            <p className="type-muted mt-1">ตัวเลขมีไว้ช่วยสังเกตตัวเอง ไม่ใช่ตัดสินคุณ</p>
          </div>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--ink-subtle)]">ตั้งแต่</span>
              <ThaiDatePicker value={fromDate} onChange={setFromDate} label="วันที่เริ่มต้น" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--ink-subtle)]">ถึง</span>
              <ThaiDatePicker value={toDate} onChange={setToDate} label="วันที่สิ้นสุด" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[var(--canvas)] p-4">
              <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">{avgEnergy}</p>
              <p className="type-meta mt-1">พลังเฉลี่ย (/5)</p>
            </div>
            <div className="rounded-2xl bg-[var(--canvas)] p-4">
              <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">
                {events.filter((e) => e.kind === 'goal').length}
              </p>
              <p className="type-meta mt-1">ก้าวที่วางไว้</p>
            </div>
            <div className="rounded-2xl bg-[var(--canvas)] p-4">
              <p className="text-2xl font-semibold text-[var(--ink)] tabular-nums">
                {events.filter((e) => e.kind === 'rest').length}
              </p>
              <p className="type-meta mt-1">ครั้งที่ได้พัก</p>
            </div>
          </div>

          {/* 7-day energy bar chart */}
          <div>
            <p className="mb-3 text-sm font-medium text-[var(--ink)]">ระดับพลัง 7 วันล่าสุด</p>
            <div
              role="img"
              aria-label={`กราฟระดับพลัง 7 วันล่าสุด: ${last7
                .map((d) => {
                  const lvl = workspace.checkIns[d]?.level ?? 0;
                  return `${formatThaiDate(d, 'dayMonth')} ${lvl > 0 ? `ระดับ ${lvl} จาก 5` : 'ไม่ได้บันทึก'}`;
                })
                .join(', ')}`}
              className="grid grid-cols-7 gap-2 items-end h-28 rounded-2xl bg-[var(--canvas)] p-3"
            >
              {last7.map((d) => {
                const lvl = workspace.checkIns[d]?.level ?? 0;
                const heightPct = lvl > 0 ? lvl * 20 : 6;
                return (
                  <div key={d} className="flex h-full flex-col items-center justify-end gap-1.5" aria-hidden="true">
                    <div
                      className="w-full max-w-[32px] rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: lvl > 0 ? 'var(--accent)' : 'var(--line)',
                        opacity: lvl > 0 ? 0.85 : 0.45,
                      }}
                      title={`${formatThaiDate(d, 'short')}: ${lvl > 0 ? `ระดับ ${lvl}/5` : 'ยังไม่ได้บันทึก'}`}
                    />
                    <span className="text-[11px] text-[var(--ink-subtle)] tabular-nums whitespace-nowrap">
                      {formatThaiDate(d, 'dayMonth')}
                    </span>
                  </div>
                );
              })}
            </div>
            <ul className="sr-only">
              {last7.map((d) => {
                const lvl = workspace.checkIns[d]?.level ?? 0;
                return (
                  <li key={d}>
                    {formatThaiDate(d, 'short')}: {lvl > 0 ? `ระดับ ${lvl} จาก 5` : 'ยังไม่ได้บันทึก'}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', 'ทั้งหมด'],
                ['checkin', 'พลัง'],
                ['goal', 'ก้าวเล็กๆ'],
                ['journal', 'บันทึก'],
                ['rest', 'เวลาพัก'],
                ['remembered', 'เก็บไว้จำ'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setHistoryFilter(id)}
                className={`min-h-[36px] rounded-xl px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  historyFilter === id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] px-5 py-10 text-center">
              <p className="type-muted">ยังไม่มีบันทึกในช่วงวันที่เลือก</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredEvents.slice(0, 50).map((ev) => (
                <article
                  key={ev.id}
                  className="flex flex-col gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--ink)]">
                      {ev.title}
                      {ev.statusLabel && (
                        <span className="ml-2 text-xs font-normal text-[var(--accent-ink)]">
                          · {ev.statusLabel}
                        </span>
                      )}
                    </p>
                    <p className="type-meta mt-0.5 truncate">{ev.detail}</p>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--ink-subtle)] tabular-nums">
                    {formatThaiDate(ev.dateKey, 'short')}
                  </span>
                </article>
              ))}
              {filteredEvents.length > 50 && (
                <p className="type-meta pt-2 text-center">
                  แสดง 50 รายการล่าสุดจากทั้งหมด {filteredEvents.length} รายการ · ลองแคบช่วงวันที่เพื่อดูรายการเก่ากว่า
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  // slow-data — honest 3-mode local/E2EE storage architecture
  const handleExportEncrypted = () => {
    if (!encryptedEnvelope) {
      onNotify('กรุณาเปิดโหมดเข้ารหัสในเครื่องก่อนส่งออกไฟล์สำรอง', 'error');
      return;
    }
    const blob = new Blob([JSON.stringify(encryptedEnvelope, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jaiyenyen-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ดาวน์โหลดไฟล์สำรองแบบเข้ารหัสแล้ว');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify('ไฟล์สำรองมีขนาดใหญ่เกิน 5 MB กรุณาตรวจสอบไฟล์อีกครั้ง', 'error');
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isEncryptedEnvelope(parsed)) {
        onNotify('ไฟล์นี้ไม่ใช่ไฟล์สำรองที่เข้ารหัสของใจเย็นเย็น', 'error');
        return;
      }
      setImportFileData(parsed);
      onNotify('อ่านไฟล์แล้ว กรุณากรอกรหัสผ่านเพื่อปลดล็อก (ข้อมูลเดิมในรอบนี้จะถูกแทนที่)');
    } catch {
      onNotify('ไม่สามารถอ่านไฟล์ได้ กรุณาตรวจสอบไฟล์อีกครั้ง', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="animate-page-in space-y-5">
      <div>
        <h1 className="type-page-title">ดูแลข้อมูล</h1>
        <p className="type-muted mt-1">
          เลือกวิธีเก็บข้อมูลโหมดใจค่อยค่อยให้เหมาะกับการใช้งานของคุณ ส่วนโหมดใจร้อนร้อนอยู่ในหน่วยความจำชั่วคราวเท่านั้น ยกเว้นก้าวถัดไปที่คุณเลือกส่งเข้าโหมดใจค่อยค่อยเอง
        </p>
      </div>

      {/* Clear optional account sync card (Supabase E2EE) */}
      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 className="type-card-title flex items-start gap-2">
            <Cloud className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {accountLabel
                ? `ซิงค์กับบัญชี ${accountLabel}`
                : 'เก็บข้อมูลข้ามเครื่องด้วยบัญชี (ไม่บังคับ)'}
            </span>
          </h2>
          <p className="type-meta mt-1.5">
            {accountLabel
              ? cloudState === 'locked'
                ? 'บัญชีของคุณยังมีข้อมูลที่ล็อกอยู่ กรอกรหัสผ่านเพื่อปลดล็อกและดึงข้อมูลกลับมา'
                : cloudState === 'syncing'
                  ? 'กำลังเข้ารหัสข้อมูลและบันทึกขึ้นบัญชี...'
                  : cloudState === 'error'
                    ? cloudError || 'ซิงค์ไม่สำเร็จชั่วคราว ข้อมูลในรอบนี้ยังอยู่ครบ'
                    : 'ข้อมูลโหมดใจค่อยค่อยถูกเข้ารหัสด้วยรหัสผ่านในเครื่องก่อนส่งขึ้นฐานข้อมูลหลัก และจะไม่เขียนข้อความจริงทิ้งไว้ในเครื่องนี้'
              : 'หากต้องการเปิดดูบันทึกข้ามเครื่อง สามารถเข้าสู่ระบบด้วยบัญชีบนฐานข้อมูลหลักเดิมหรือสร้างบัญชีใหม่ได้ ข้อมูลจะถูกเข้ารหัสด้วยรหัสผ่านของคุณก่อนส่งขึ้นเก็บเสมอ'}
          </p>
        </div>
        <button
          type="button"
          id="slow-data-auth-btn"
          onClick={onOpenAuth}
          className="min-h-[42px] shrink-0 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] cursor-pointer whitespace-nowrap"
        >
          {accountLabel
            ? cloudState === 'locked'
              ? 'ปลดล็อกข้อมูล'
              : 'จัดการบัญชี'
            : 'เข้าสู่ระบบ / สมัคร'}
        </button>
      </section>

      <p className="px-1 text-xs font-medium text-[var(--ink-subtle)]">
        หรือเลือกเก็บเฉพาะในเครื่องนี้ (ไม่ต้องใช้บัญชี)
      </p>

      {/* Clear 3-option model with honest labels */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={onSelectMemoryMode}
          className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors cursor-pointer ${
            storageMode === 'memory'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]'
          }`}
        >
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">ความจำชั่วคราว</h2>
            <p className="type-meta mt-2">
              ไม่เขียนอะไรลงเครื่องเลย ปิดหรือรีเฟรชหน้าเว็บเมื่อไรข้อมูลจะหายทันที เหมาะกับคอมพิวเตอร์ส่วนรวม
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-[var(--accent-ink)]">
            {storageMode === 'memory' ? 'กำลังใช้งานอยู่' : 'เลือกใช้วิธีนี้'}
          </span>
        </button>

        <div
          className={`flex flex-col justify-between rounded-2xl border p-5 ${
            storageMode === 'encrypted'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--line)] bg-[var(--surface)]'
          }`}
        >
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]">
              <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              เข้ารหัสในเครื่อง
            </h2>
            <p className="type-meta mt-2">
              เข้ารหัสด้วยรหัสผ่านของคุณก่อนบันทึก ไม่เก็บข้อความจริงไว้บนเครื่อง และส่งออกไฟล์สำรองไปเปิดเครื่องอื่นได้
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-[var(--accent-ink)]">
            {storageMode === 'encrypted'
              ? vaultLocked
                ? 'ล็อกอยู่ · ต้องกรอกรหัสผ่าน'
                : saveStatus === 'saving'
                  ? 'กำลังเข้ารหัส...'
                  : 'เปิดใช้งานอยู่'
              : 'ตั้งรหัสผ่านด้านล่าง'}
          </span>
        </div>

        <button
          type="button"
          onClick={onSelectLocalMode}
          className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors cursor-pointer ${
            storageMode === 'local'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]'
          }`}
        >
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">เก็บในเครื่องแบบไม่ล็อก</h2>
            <p className="type-meta mt-2">
              เปิดใช้งานต่อได้ทันทีโดยไม่ต้องกรอกรหัสผ่าน เหมาะกับมือถือหรือคอมส่วนตัวที่คุณใช้คนเดียว (ไม่ได้เข้ารหัส)
            </p>
          </div>
          <span className="mt-4 text-xs font-medium text-[var(--accent-ink)]">
            {storageMode === 'local' ? 'กำลังใช้งานอยู่' : 'เลือกใช้วิธีนี้'}
          </span>
        </button>
      </section>

      {/* Encrypted vault management */}
      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="type-card-title">ตั้งค่าหรือปลดล็อกข้อมูลที่เข้ารหัส</h2>
            <p className="type-meta mt-0.5">
              หมายเหตุสำคัญ: หากลืมรหัสผ่านจะไม่สามารถกู้คืนข้อมูลที่เข้ารหัสไว้ได้
            </p>
          </div>
          {storageMode === 'encrypted' && !vaultLocked && (
            <button
              type="button"
              onClick={onLockVault}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--line)] px-3.5 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              ล็อกตอนนี้
            </button>
          )}
        </div>

        {storageMode === 'encrypted' && vaultLocked ? (
          <form
            className="flex flex-wrap gap-2.5"
            onSubmit={async (e) => {
              e.preventDefault();
              setVaultBusy(true);
              try {
                await onUnlockEncrypted(unlockPass);
                setUnlockPass('');
              } finally {
                setVaultBusy(false);
              }
            }}
          >
            <input
              type="password"
              value={unlockPass}
              onChange={(e) => setUnlockPass(e.target.value)}
              placeholder="กรอกรหัสผ่านเพื่อปลดล็อก"
              className="min-w-[220px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={vaultBusy || !unlockPass}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] disabled:opacity-50 cursor-pointer"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              ปลดล็อกข้อมูล
            </button>
          </form>
        ) : (
          <form
            className="flex flex-wrap gap-2.5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (newPass.length < 8) {
                onNotify('กรุณาตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร', 'error');
                return;
              }
              setVaultBusy(true);
              try {
                await onEnableEncrypted(newPass);
                setNewPass('');
              } finally {
                setVaultBusy(false);
              }
            }}
          >
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder={
                storageMode === 'encrypted'
                  ? 'เปลี่ยนรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)'
                  : 'ตั้งรหัสผ่านสำหรับเข้ารหัส (อย่างน้อย 8 ตัวอักษร)'
              }
              className="min-w-[240px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={vaultBusy || newPass.length < 8}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] disabled:opacity-50 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {storageMode === 'encrypted' ? 'บันทึกรหัสผ่านใหม่' : 'เปิดโหมดเข้ารหัส'}
            </button>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={handleExportEncrypted}
            disabled={!encryptedEnvelope}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)] disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            ส่งออกไฟล์สำรองเข้ารหัส
          </button>

          <label className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)] cursor-pointer">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>นำเข้าไฟล์สำรอง</span>
            <input type="file" accept=".json,application/json" onChange={handleImportFile} className="sr-only" />
          </label>
        </div>
        <p className="type-meta">
          ไฟล์สำรองเป็นไฟล์ JSON ที่เข้ารหัสเฉพาะข้อมูลโหมดใจค่อยค่อย (อ่านตรงๆ ไม่ได้ถ้าไม่มีรหัสผ่าน) และเมื่อนำเข้าจะแทนที่ข้อมูลโหมดใจค่อยค่อยในเบราว์เซอร์นี้
        </p>

        {importFileData && (
          <form
            className="flex flex-wrap gap-2.5 rounded-2xl bg-[var(--canvas)] p-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setVaultBusy(true);
              try {
                await onImportEncrypted(importFileData, importPass);
                setImportFileData(null);
                setImportPass('');
              } finally {
                setVaultBusy(false);
              }
            }}
          >
            <input
              type="password"
              value={importPass}
              onChange={(e) => setImportPass(e.target.value)}
              placeholder="กรอกรหัสผ่านของไฟล์สำรอง"
              className="min-w-[200px] flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
            <button
              type="submit"
              disabled={vaultBusy || !importPass}
              className="min-h-[40px] rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] cursor-pointer"
            >
              กู้คืนข้อมูลจากไฟล์
            </button>
          </form>
        )}
      </section>

      {/* Clear data */}
      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="type-card-title">เริ่มพื้นที่ใหม่</h2>
          <p className="type-meta mt-0.5">
            {hasWorkspaceData(workspace) || encryptedEnvelope
              ? 'ลบข้อมูลทั้งหมดที่บันทึกไว้ในเครื่องนี้และกลับไปโหมดความจำชั่วคราว'
              : 'ยังไม่มีข้อมูลที่ถูกบันทึกไว้ในเครื่องนี้'}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await onConfirm({
              title: 'ล้างข้อมูลใจค่อยค่อยทั้งหมด?',
              text: 'ข้อมูลเป้าหมาย บันทึก และไฟล์เข้ารหัสในเบราว์เซอร์นี้จะถูกลบทั้งหมด',
              confirmLabel: 'ล้างทั้งหมด',
              danger: true,
            });
            if (ok) await onClearAllData();
          }}
          className="min-h-[42px] rounded-xl border border-[var(--line)] px-4 text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
        >
          ล้างข้อมูลทั้งหมด
        </button>
      </section>

      <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-3">
        <h2 className="type-card-title">สรุปสั้นๆ เรื่องข้อมูลและรหัสผ่าน</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs leading-relaxed text-[var(--ink-muted)]">
          <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
            <p className="font-medium text-[var(--ink)]">ตอนนี้ข้อความของฉันอยู่ที่ไหน?</p>
            <p className="mt-1">
              โหมดใจร้อนร้อนอยู่ในแท็บนี้เท่านั้น ส่วนโหมดใจค่อยค่อยเก็บตามโหมดที่คุณเลือกด้านบน (หรือเข้ารหัสส่งขึ้นบัญชีหากเข้าสู่ระบบอยู่)
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
            <p className="font-medium text-[var(--ink)]">รีเฟรชหรือปิดเว็บแล้วอะไรจะหาย?</p>
            <p className="mt-1">
              ข้อความในโหมดใจร้อนร้อน ถังพัก และโหมด “ความจำชั่วคราว” จะหายทันที ส่วนข้อมูลที่เลือกเก็บในเครื่องหรือซิงค์บัญชีจะยังอยู่
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
            <p className="font-medium text-[var(--ink)]">มีอะไรส่งขึ้นบัญชีหรือไม่?</p>
            <p className="mt-1">
              ถ้าไม่เข้าสู่ระบบจะไม่มีอะไรส่งขึ้นบัญชี หากเข้าสู่ระบบจะส่งเฉพาะข้อมูลโหมดใจค่อยค่อยแบบเข้ารหัส (ไม่ส่งข้อความห้องระบายหรือร่างข้อความ)
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--canvas)] p-3.5">
            <p className="font-medium text-[var(--ink)]">กดลบแล้วลบจากที่ใดบ้าง?</p>
            <p className="mt-1">
              ปุ่มล้างข้อมูลในหน้านี้ลบเฉพาะข้อมูลในเครื่องนี้ ส่วนการลบข้อมูลบนบัญชีหรือลบบัญชีถาวรทำได้จากหน้า “จัดการบัญชี”
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--canvas)] p-3.5 sm:col-span-2">
            <p className="font-medium text-[var(--ink)]">ลืมรหัสผ่านบัญชี กับ ลืมรหัสปลดล็อกข้อมูล ต่างกันอย่างไร?</p>
            <p className="mt-1">
              รหัสผ่านบัญชีใช้สำหรับเข้าสู่ระบบอีเมล (รีเซ็ตได้ผ่านระบบบัญชี) ส่วนรหัสปลดล็อกข้อมูลใช้ถอดรหัสข้อความที่เข้ารหัสในเครื่องหรือไฟล์สำรอง — หากใช้ Google เข้าสู่ระบบสองรหัสนี้จะแยกกัน และหากลืมรหัสปลดล็อกข้อมูลจะไม่สามารถเปิดอ่านข้อมูลที่เข้ารหัสไว้เดิมได้
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
