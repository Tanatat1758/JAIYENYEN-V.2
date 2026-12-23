import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Phone,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ToolIcon } from '../components/Icons';
import { FlameMascot } from '../components/Mascots';
import { TimerWidget } from '../components/TimerWidget';
import {
  BUBBLE_COUNT,
  EMOTION_OPTIONS,
  HOT_TOOLS,
  INITIAL_REFLECT_DRAFT,
  POP_WORDS,
  REFLECTION_STEPS,
} from '../lib/constants';
import { playSoftPop } from '../lib/sound';
import { createId } from '../lib/workspace';
import type { HotSession, ReflectDraft, RouteId, TimerState, TrashItem } from '../types';

interface HotViewsProps {
  route: RouteId;
  session: HotSession;
  timer: TimerState;
  soundEnabled: boolean;
  onNavigate: (route: RouteId) => void;
  onUpdateSession: (updater: (prev: HotSession) => HotSession) => void;
  onSendNextStepToSlow: (text: string) => void;
  onTimerSelect: (sec: number) => void;
  onTimerToggle: () => void;
  onTimerReset: () => void;
  onNotify: (msg: string, tone?: 'default' | 'error') => void;
  onConfirm: (opts: {
    title: string;
    text: string;
    confirmLabel?: string;
    danger?: boolean;
  }) => Promise<boolean>;
}

interface PopFeedback {
  id: number;
  index: number;
  word: string;
}

const HOT_TIMER_PRESETS = [
  { label: '30 วินาที', sec: 30 },
  { label: '1 นาที', sec: 60 },
  { label: '2 นาที', sec: 120 },
] as const;

const BUBBLE_VARIANTS = ['warm', 'peach', 'amber'] as const;

const INTENSITY_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function IntensityCheckCard({
  before,
  after,
  onChangeBefore,
  onChangeAfter,
  onReset,
}: {
  before: number | null;
  after: number | null;
  onChangeBefore: (val: number) => void;
  onChangeAfter: (val: number) => void;
  onReset: () => void;
}) {
  const diff = before !== null && after !== null ? after - before : null;

  return (
    <section
      aria-label="วัดระดับความเข้มข้นของอารมณ์ก่อนและหลัง"
      className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            เช็กระดับอารมณ์ก่อน–หลัง (ไม่บังคับ)
          </h2>
          <p className="type-meta mt-0.5">
            ใช้ดูจังหวะของใจตัวเองชั่วคราว ไม่บันทึกและไม่ส่งขึ้นบัญชี
          </p>
        </div>
        {(before !== null || after !== null) && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:underline cursor-pointer"
          >
            ล้างค่า
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink)]">ก่อนเริ่ม</span>
            <span className="tabular-nums text-[var(--ink-subtle)]">
              {before !== null ? `${before} / 10` : 'ยังไม่เลือก'}
            </span>
          </div>
          <div className="grid grid-cols-11 gap-1" role="group" aria-label="ระดับอารมณ์ก่อนเริ่ม">
            {INTENSITY_LEVELS.map((n) => {
              const active = before === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeBefore(n)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-[var(--ink-subtle)]">
            <span>สงบมาก</span>
            <span>เข้มข้นมาก</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink)]">หลังพัก</span>
            <span className="tabular-nums text-[var(--ink-subtle)]">
              {after !== null ? `${after} / 10` : 'ยังไม่เลือก'}
            </span>
          </div>
          <div className="grid grid-cols-11 gap-1" role="group" aria-label="ระดับอารมณ์หลังพัก">
            {INTENSITY_LEVELS.map((n) => {
              const active = after === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeAfter(n)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-[var(--ink-subtle)]">
            <span>สงบมาก</span>
            <span>เข้มข้นมาก</span>
          </div>
        </div>
      </div>

      {diff !== null && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs leading-relaxed tabular-nums ${
            diff > 0
              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
          }`}
        >
          {diff < 0
            ? `เปลี่ยนจาก ${before} → ${after} (เบาลง ${Math.abs(diff)} ระดับ)`
            : diff === 0
              ? `เปลี่ยนจาก ${before} → ${after} (เท่าเดิม) ไม่จำเป็นต้องรีบหาย ลองพักต่ออีกสักครู่ได้`
              : `เปลี่ยนจาก ${before} → ${after} (หนักขึ้น ${diff} ระดับ) หากไม่ไหว ลองหยุดพักหรือคุยกับคนที่ไว้ใจหรือสายด่วน 1323 ได้เลย`}
        </div>
      )}
    </section>
  );
}

export function HotViews({
  route,
  session,
  timer,
  soundEnabled,
  onNavigate,
  onUpdateSession,
  onSendNextStepToSlow,
  onTimerSelect,
  onTimerToggle,
  onTimerReset,
  onNotify,
  onConfirm,
}: HotViewsProps) {
  const [popEffects, setPopEffects] = useState<PopFeedback[]>([]);
  const [draftCooldownEnd, setDraftCooldownEnd] = useState<number | null>(null);
  const [draftCooldownSec, setDraftCooldownSec] = useState(0);

  useEffect(() => {
    if (!draftCooldownEnd) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((draftCooldownEnd - Date.now()) / 1000));
      setDraftCooldownSec(rem);
      if (rem <= 0) {
        setDraftCooldownEnd(null);
        onUpdateSession((prev) => ({ ...prev, draftCooldownDone: true }));
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [draftCooldownEnd, onUpdateSession]);

  const moveToTrash = (source: TrashItem['source'], label: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onUpdateSession((prev) => ({
      ...prev,
      trash: [
        { id: createId('trash'), source, label, text: trimmed, createdAt: Date.now() },
        ...prev.trash,
      ],
    }));
  };

  const copyText = async (text: string, successMsg: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      onNotify(successMsg);
    } catch {
      onNotify('ไม่สามารถคัดลอกอัตโนมัติได้ ลองเลือกข้อความแล้วกดคัดลอกเอง', 'error');
    }
  };

  if (route === 'hot-home') {
    const hubTools = HOT_TOOLS.filter((t) => t.id !== 'hot-home');
    return (
      <div className="animate-page-in space-y-6">
        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-card)]">
          <div className="flex flex-col-reverse gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg">
              <p className="type-meta mb-2">โหมดใจร้อนร้อน</p>
              <h1 className="type-display">
                ให้ความรู้สึกมีที่วาง
                <br />
                ก่อนค่อยๆ ไปต่อ
              </h1>
              <p className="type-muted mt-3">
                ไม่ต้องดับทุกความรู้สึกทันที แค่เว้นพื้นที่เล็กๆ ให้ตัวเองได้หยุดและหายใจ
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('hot-pause')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  พักหายใจ 1 นาที
                </button>
              </div>
            </div>
            <div className="shrink-0">
              <FlameMascot size="lg" />
            </div>
          </div>
        </section>

        <section aria-label="เครื่องมือในโหมดใจร้อนร้อน">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hubTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:shadow-[var(--shadow-card)] cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <ToolIcon name={tool.icon} />
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[var(--ink-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <h2 className="type-card-title mt-4">{tool.label}</h2>
                  <p className="type-muted mt-1.5 text-[0.82rem]">{tool.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (route === 'hot-pop') {
    const poppedSet = new Set(session.popped);
    const poppedCount = poppedSet.size;
    const allDone = poppedCount >= BUBBLE_COUNT;

    const popBubble = (index: number) => {
      if (poppedSet.has(index)) return;
      playSoftPop(soundEnabled);
      const word = POP_WORDS[index % POP_WORDS.length];
      const fxId = Date.now() + index;
      setPopEffects((prev) => [...prev.slice(-8), { id: fxId, index, word }]);
      window.setTimeout(() => {
        setPopEffects((prev) => prev.filter((item) => item.id !== fxId));
      }, 640);

      onUpdateSession((prev) => {
        if (prev.popped.includes(index)) return prev;
        const nextPopped = [...prev.popped, index];
        const completed = nextPopped.length >= BUBBLE_COUNT;
        return {
          ...prev,
          popped: nextPopped,
          popRounds: completed ? prev.popRounds + 1 : prev.popRounds,
        };
      });
    };

    const resetBoard = () => {
      onUpdateSession((prev) => ({ ...prev, popped: [] }));
      onNotify('วางแผงฟองสบู่ชุดใหม่แล้ว');
    };

    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">ป็อปแป๊กคลายเครียด</h1>
          <p className="type-muted mt-1">
            กดฟองสบู่ทีละฟอง ให้มือและใจได้ค่อยๆ ผ่อนจังหวะลง
          </p>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-[var(--ink-muted)] tabular-nums">
              <span className="font-medium text-[var(--ink)]">
                {poppedCount} / {BUBBLE_COUNT} ฟอง
              </span>
            </div>
            <button
              type="button"
              onClick={resetBoard}
              disabled={poppedCount === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              เติมฟองใหม่
            </button>
          </div>

          {/* 4 cols on <=420px (4x9=36) and 6 cols on larger screens (6x6=36) — zero orphan bubbles */}
          <div
            className="grid grid-cols-4 min-[421px]:grid-cols-6 gap-3 sm:gap-3.5 rounded-2xl bg-[var(--surface-soft)] p-4 sm:p-5"
            data-testid="pop-board"
          >
            {Array.from({ length: BUBBLE_COUNT }, (_, idx) => {
              const isPopped = poppedSet.has(idx);
              const fx = popEffects.find((e) => e.index === idx);
              const variant = BUBBLE_VARIANTS[idx % BUBBLE_VARIANTS.length];
              return (
                <div key={idx} className="relative aspect-square">
                  <button
                    type="button"
                    data-variant={variant}
                    onClick={() => popBubble(idx)}
                    aria-pressed={isPopped}
                    aria-disabled={isPopped}
                    aria-label={isPopped ? `ฟองที่ ${idx + 1} แตกแล้ว` : `กดฟองที่ ${idx + 1}`}
                    className={`h-full w-full rounded-full transition-transform duration-150 ${
                      isPopped
                        ? 'soap-bubble-popped scale-90 cursor-default'
                        : 'soap-bubble cursor-pointer hover:scale-[1.04] active:scale-90'
                    }`}
                  />
                  {fx && (
                    <>
                      <span
                        aria-hidden="true"
                        className="animate-bubble-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--accent)]"
                      />
                      <span
                        aria-hidden="true"
                        className="animate-bubble-word pointer-events-none absolute left-1/2 top-1/2 text-xs font-semibold text-[var(--accent-ink)] whitespace-nowrap"
                      >
                        {fx.word}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {allDone && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--accent-soft)] p-4">
              <p className="text-sm text-[var(--ink)]">
                ครบทั้ง 36 ฟองแล้ว ตอนนี้หายใจสบายขึ้นบ้างไหม
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('hot-pause')}
                  className="min-h-[38px] rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-fg)] cursor-pointer whitespace-nowrap"
                >
                  ไปพักหายใจต่อ
                </button>
                <button
                  type="button"
                  onClick={resetBoard}
                  className="min-h-[38px] rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] cursor-pointer whitespace-nowrap"
                >
                  เติมฟองอีกรอบ
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (route === 'hot-vent') {
    const handleTrash = () => {
      if (!session.ventText.trim()) return;
      moveToTrash('vent', 'ข้อความจากห้องระบาย', session.ventText);
      onUpdateSession((prev) => ({ ...prev, ventText: '' }));
      onNotify('ย้ายไปวางไว้ในถังพักข้อความแล้ว');
    };

    const handleClear = async () => {
      if (!session.ventText.trim()) return;
      const ok = await onConfirm({
        title: 'ล้างข้อความในห้องระบาย?',
        text: 'ข้อความนี้จะหายไปทันทีและไม่ได้ถูกเก็บไว้ที่ไหน',
        confirmLabel: 'ล้างข้อความ',
        danger: true,
      });
      if (!ok) return;
      onUpdateSession((prev) => ({ ...prev, ventText: '' }));
      onNotify('ล้างข้อความแล้ว');
    };

    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">ห้องระบาย</h1>
          <p className="type-muted mt-1">
            เขียนสิ่งที่ค้างอยู่ในใจได้เลย ไม่ต้องสุภาพ ไม่ต้องเรียงประโยคให้สวย
          </p>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <label htmlFor="hot-vent-textarea" className="sr-only">
            พื้นที่เขียนระบายความรู้สึก
          </label>
          <textarea
            id="hot-vent-textarea"
            rows={8}
            value={session.ventText}
            onChange={(e) =>
              onUpdateSession((prev) => ({ ...prev, ventText: e.target.value }))
            }
            placeholder="ตอนนี้มีอะไรค้างอยู่ในใจบ้าง..."
            className="w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4 text-[var(--ink)] leading-relaxed placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="type-meta">เก็บเฉพาะรอบนี้ รีเฟรชเมื่อไรข้อความจะหายไป</span>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClear}
                disabled={!session.ventText.trim()}
                className="min-h-[42px] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] disabled:opacity-45 cursor-pointer"
              >
                ล้างทิ้งเลย
              </button>
              <button
                type="button"
                onClick={handleTrash}
                disabled={!session.ventText.trim()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                วางลงถังพักข้อความ
              </button>
            </div>
          </div>

          <div className="mt-5 border-t border-[var(--line)] pt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="type-meta flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>ต้องการคนรับฟัง? สายด่วนสุขภาพจิต 1323 (ฟรี ตลอด 24 ชั่วโมง)</span>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer whitespace-nowrap"
            >
              ดูช่องทางช่วยเหลือ
            </button>
          </div>
        </section>

        <IntensityCheckCard
          before={session.intensityBefore}
          after={session.intensityAfter}
          onChangeBefore={(val) => onUpdateSession((prev) => ({ ...prev, intensityBefore: val }))}
          onChangeAfter={(val) => onUpdateSession((prev) => ({ ...prev, intensityAfter: val }))}
          onReset={() =>
            onUpdateSession((prev) => ({ ...prev, intensityBefore: null, intensityAfter: null }))
          }
        />
      </div>
    );
  }

  if (route === 'hot-pause') {
    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">พักสักครู่</h1>
          <p className="type-muted mt-1">
            เว้นระยะจากเรื่องที่กวนใจสักครึ่งนาทีหรือหนึ่งนาที แล้วค่อยกลับมาดูใหม่
          </p>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-9 sm:p-10 shadow-[var(--shadow-card)]">
          <TimerWidget
            presets={HOT_TIMER_PRESETS}
            timer={timer}
            onSelectDuration={onTimerSelect}
            onToggle={onTimerToggle}
            onReset={onTimerReset}
            caption="แค่สังเกตลมหายใจเข้าออกตามธรรมชาติ ไม่ต้องฝืนทำให้สงบทันที"
          />
        </section>

        <IntensityCheckCard
          before={session.intensityBefore}
          after={session.intensityAfter}
          onChangeBefore={(val) => onUpdateSession((prev) => ({ ...prev, intensityBefore: val }))}
          onChangeAfter={(val) => onUpdateSession((prev) => ({ ...prev, intensityAfter: val }))}
          onReset={() =>
            onUpdateSession((prev) => ({ ...prev, intensityBefore: null, intensityAfter: null }))
          }
        />
      </div>
    );
  }

  if (route === 'hot-reflect') {
    const r = session.reflect;
    const total = REFLECTION_STEPS.length;
    const current = REFLECTION_STEPS[Math.min(r.step, total - 1)];
    const isSummary = r.step >= total;

    const patchReflect = (patch: Partial<ReflectDraft>) => {
      onUpdateSession((prev) => ({
        ...prev,
        reflect: { ...prev.reflect, ...patch },
      }));
    };

    const toggleEmotion = (emo: string) => {
      const exists = r.emotions.includes(emo);
      patchReflect({
        emotions: exists ? r.emotions.filter((e) => e !== emo) : [...r.emotions, emo],
      });
    };

    const summaryText = [
      r.situation && `เหตุการณ์: ${r.situation}`,
      r.thought && `ความคิดแรก: ${r.thought}`,
      (r.emotions.length > 0 || r.customEmotion) &&
        `ความรู้สึก: ${[...r.emotions, r.customEmotion].filter(Boolean).join(', ')} (ความเข้มข้น ${r.intensity}/10)`,
      r.evidenceFor && `ข้อมูลที่สนับสนุน: ${r.evidenceFor}`,
      r.evidenceAgainst && `ข้อมูลอีกมุม: ${r.evidenceAgainst}`,
      r.balancedThought && `มุมมองที่สมดุล: ${r.balancedThought}`,
      r.canControl && `พอจัดการได้: ${r.canControl}`,
      r.cannotControl && `นอกการควบคุม: ${r.cannotControl}`,
      r.nextStep && `ก้าวเล็กๆ ถัดไป: ${r.nextStep}`,
    ]
      .filter(Boolean)
      .join('\n');

    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">เข้าใจตัวเอง</h1>
          <p className="type-muted mt-1">ค่อยๆ สำรวจทีละขั้น ข้ามข้อที่ยังไม่พร้อมตอบได้เลย</p>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7 shadow-[var(--shadow-card)]">
          {/* Quiet progress indicator */}
          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-subtle)] tabular-nums">
              <span>{isSummary ? 'สรุปมุมมองของคุณ' : `ขั้นที่ ${r.step + 1} จาก ${total} · ${current.title}`}</span>
              <span>{isSummary ? 'เสร็จแล้ว' : `${Math.round(((r.step + 1) / total) * 100)}%`}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${isSummary ? 100 : ((r.step + 1) / total) * 100}%` }}
              />
            </div>
          </div>

          {!isSummary ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[var(--ink)]">{current.prompt}</h2>
                <p className="type-muted mt-1">{current.hint}</p>
              </div>

              {r.step === 2 ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    {EMOTION_OPTIONS.map((emo) => {
                      const active = r.emotions.includes(emo);
                      return (
                        <button
                          key={emo}
                          type="button"
                          onClick={() => toggleEmotion(emo)}
                          aria-pressed={active}
                          className={`min-h-[42px] rounded-xl px-4 text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'border border-[var(--line)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                          }`}
                        >
                          {emo}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label
                      htmlFor="reflect-custom-emotion"
                      className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                    >
                      หรือคำอื่นที่ตรงกว่า (ไม่บังคับ)
                    </label>
                    <input
                      id="reflect-custom-emotion"
                      type="text"
                      value={r.customEmotion}
                      onChange={(e) => patchReflect({ customEmotion: e.target.value })}
                      placeholder="เช่น อึดอัด, น้อยใจ..."
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-2.5 text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <label htmlFor="reflect-intensity" className="font-medium text-[var(--ink)]">
                        ความเข้มข้นตอนนี้
                      </label>
                      <span className="font-semibold text-[var(--accent-ink)] tabular-nums">
                        {r.intensity} / 10
                      </span>
                    </div>
                    <input
                      id="reflect-intensity"
                      type="range"
                      min={1}
                      max={10}
                      value={r.intensity}
                      onChange={(e) => patchReflect({ intensity: Number(e.target.value) })}
                      className="w-full accent-[var(--accent)]"
                    />
                    <div className="mt-1 flex justify-between text-xs text-[var(--ink-subtle)]">
                      <span>เบาๆ</span>
                      <span>ค่อนข้างหนัก</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {current.fields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`reflect-${field.key}`}
                        className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
                      >
                        {field.label}
                      </label>
                      <textarea
                        id={`reflect-${field.key}`}
                        rows={4}
                        value={r[field.key]}
                        onChange={(e) => patchReflect({ [field.key]: e.target.value })}
                        placeholder={field.placeholder}
                        className="w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-[var(--ink)] leading-relaxed placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => patchReflect({ step: Math.max(0, r.step - 1) })}
                  disabled={r.step === 0}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  ย้อนกลับ
                </button>

                <button
                  type="button"
                  onClick={() => patchReflect({ step: r.step + 1 })}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
                >
                  <span>{r.step === total - 1 ? 'ดูสรุป' : 'ขั้นถัดไป'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[var(--canvas)] p-4 sm:p-5">
                {summaryText ? (
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-[var(--ink)]">
                    {summaryText}
                  </pre>
                ) : (
                  <p className="text-sm text-[var(--ink-muted)]">
                    ยังไม่ได้กรอกข้อความไว้ ไม่เป็นไรเลย แวะมาพักใจได้เสมอ
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => patchReflect({ step: 0 })}
                  className="min-h-[42px] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
                >
                  กลับไปแก้
                </button>
                <button
                  type="button"
                  disabled={!summaryText}
                  onClick={() => copyText(summaryText, 'คัดลอกสรุปแล้ว')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)] disabled:opacity-45 cursor-pointer"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  คัดลอกสรุป
                </button>
                {r.nextStep.trim() && (
                  <button
                    type="button"
                    onClick={() => onSendNextStepToSlow(r.nextStep.trim())}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 text-sm font-medium text-[var(--accent-ink)] hover:opacity-90 cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    ส่งก้าวถัดไปเข้าโหมดใจค่อยค่อย
                  </button>
                )}
                <button
                  type="button"
                  disabled={!summaryText}
                  onClick={() => {
                    moveToTrash('reflect', 'สรุปจากการเข้าใจตัวเอง', summaryText);
                    patchReflect({ ...INITIAL_REFLECT_DRAFT });
                    onNotify('วางสรุปไว้ในถังพักข้อความแล้ว');
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  วางลงถังพักแล้วเริ่มใหม่
                </button>
              </div>
              {r.nextStep.trim() && (
                <p className="type-meta">
                  หากกด “ส่งก้าวถัดไปเข้าโหมดใจค่อยค่อย” เฉพาะข้อความก้าวถัดไปจะถูกเก็บตามวิธีที่เลือกไว้ในโหมดนั้น (และซิงค์ขึ้นบัญชีหากเข้าสู่ระบบอยู่)
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (route === 'hot-draft') {
    return (
      <div className="animate-page-in space-y-5">
        <div>
          <h1 className="type-page-title">ร่างไว้ก่อน</h1>
          <p className="type-muted mt-1">
            พักคำพูดไว้ที่นี่ก่อนส่งจริง ช่วยให้เราเลือกคำที่อยากพูดจริงๆ ได้ง่ายขึ้น
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <label htmlFor="hot-draft-raw" className="type-card-title block">
              ฉบับแรกที่อยากพูดออกไป
            </label>
            <p className="type-meta mt-0.5 mb-3">เขียนตามที่รู้สึกก่อน ไม่ต้องเซ็นเซอร์ตัวเอง</p>
            <textarea
              id="hot-draft-raw"
              rows={7}
              value={session.draftRaw}
              onChange={(e) =>
                onUpdateSession((prev) => ({ ...prev, draftRaw: e.target.value }))
              }
              placeholder="อยากบอกเขาว่า..."
              className="w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-[var(--ink)] leading-relaxed focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </section>

          <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <label htmlFor="hot-draft-reviewed" className="type-card-title block">
              ฉบับที่อยากส่งจริงๆ
            </label>
            <p className="type-meta mt-0.5 mb-3">ลองปรับให้นิ่งขึ้น ชัดขึ้น หรือรออีกสักพักก่อนค่อยส่ง</p>
            <textarea
              id="hot-draft-reviewed"
              rows={7}
              value={session.draftReviewed}
              onChange={(e) =>
                onUpdateSession((prev) => ({ ...prev, draftReviewed: e.target.value }))
              }
              placeholder="เมื่อพร้อมแล้ว จะปรับเป็นประโยคว่า..."
              className="w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-3.5 text-[var(--ink)] leading-relaxed focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!session.draftReviewed.trim()}
            onClick={() => {
              if (draftCooldownSec > 0) return;
              if (draftCooldownEnd === null && !session.draftReviewed.trim()) return;
              if (draftCooldownEnd === null && session.draftCooldownDone !== true) {
                setDraftCooldownEnd(Date.now() + 30_000);
                return;
              }
              copyText(session.draftReviewed, 'คัดลอกฉบับปรับแล้วเรียบร้อย');
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            {draftCooldownSec > 0
              ? `รอทบทวนสักครู่ (${draftCooldownSec} วิ)`
              : 'คัดลอกฉบับปรับแล้ว'}
          </button>

          {draftCooldownSec > 0 && (
            <button
              type="button"
              onClick={() => {
                setDraftCooldownEnd(null);
                setDraftCooldownSec(0);
                onUpdateSession((prev) => ({ ...prev, draftCooldownDone: true }));
                copyText(session.draftReviewed, 'คัดลอกฉบับปรับแล้วเรียบร้อย');
              }}
              className="min-h-[42px] px-2 text-xs font-medium text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:underline cursor-pointer"
            >
              ข้ามและคัดลอกเลย
            </button>
          )}

          <button
            type="button"
            disabled={!session.draftRaw.trim() && !session.draftReviewed.trim()}
            onClick={() => {
              const combined = [
                session.draftRaw && `ฉบับแรก: ${session.draftRaw}`,
                session.draftReviewed && `ฉบับปรับแล้ว: ${session.draftReviewed}`,
              ]
                .filter(Boolean)
                .join('\n\n');
              moveToTrash('draft', 'ข้อความจากร่างไว้ก่อน', combined);
              onUpdateSession((prev) => ({
                ...prev,
                draftRaw: '',
                draftReviewed: '',
                draftCooldownDone: false,
              }));
              setDraftCooldownEnd(null);
              setDraftCooldownSec(0);
              onNotify('ย้ายฉบับร่างไปวางในถังพักข้อความแล้ว');
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] disabled:opacity-45 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            วางลงถังพักข้อความ
          </button>
        </div>
      </div>
    );
  }

  // hot-trash
  const clearAllTrash = async () => {
    const ok = await onConfirm({
      title: 'ปล่อยข้อความทั้งหมดในถังพัก?',
      text: 'รายการทั้งหมดจะถูกลบออกจากหน่วยความจำรอบนี้ทันที',
      confirmLabel: 'ลบทั้งหมด',
      danger: true,
    });
    if (!ok) return;
    onUpdateSession((prev) => ({ ...prev, trash: [] }));
    onNotify('ปล่อยข้อความทั้งหมดแล้ว');
  };

  return (
    <div className="animate-page-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title">ถังพักข้อความ</h1>
          <p className="type-muted mt-1">
            ข้อความที่คุณพักไว้ชั่วคราวจะหายไปเองเมื่อปิดหรือรีเฟรชหน้านี้
          </p>
        </div>
        {session.trash.length > 0 && (
          <button
            type="button"
            onClick={clearAllTrash}
            className="min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
          >
            ปล่อยทั้งหมด
          </button>
        )}
      </div>

      {session.trash.length === 0 ? (
        <section className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--ink)]">ถังพักข้อความยังว่างอยู่</p>
          <p className="type-muted mt-1">
            เมื่อวางข้อความจากห้องระบาย ร่างไว้ก่อน หรือเข้าใจตัวเอง ข้อความจะมาพักอยู่ที่นี่
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {session.trash.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[var(--ink-subtle)]">
                  {item.label}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => copyText(item.text, 'คัดลอกข้อความจากถังพักแล้ว')}
                    className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                  >
                    คัดลอก
                  </button>
                  {(item.source === 'vent' || item.source === 'draft') && (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.source === 'vent') {
                          onUpdateSession((prev) => ({
                            ...prev,
                            ventText: prev.ventText
                              ? `${prev.ventText}\n\n${item.text}`
                              : item.text,
                            trash: prev.trash.filter((t) => t.id !== item.id),
                          }));
                          onNavigate('hot-vent');
                          onNotify('ดึงกลับไปที่ห้องระบายแล้ว');
                        } else {
                          onUpdateSession((prev) => ({
                            ...prev,
                            draftRaw: prev.draftRaw
                              ? `${prev.draftRaw}\n\n${item.text}`
                              : item.text,
                            trash: prev.trash.filter((t) => t.id !== item.id),
                          }));
                          onNavigate('hot-draft');
                          onNotify('ดึงกลับไปที่ร่างไว้ก่อนแล้ว');
                        }
                      }}
                      className="text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                      ดึงกลับ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSession((prev) => ({
                        ...prev,
                        trash: prev.trash.filter((t) => t.id !== item.id),
                      }));
                      onNotify('ปล่อยข้อความแล้ว');
                    }}
                    className="text-xs font-medium text-[var(--danger)] hover:underline cursor-pointer"
                  >
                    ลบออก
                  </button>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                {item.text}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
