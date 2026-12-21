import { Pause, Play, RotateCcw } from 'lucide-react';
import { formatDurationMMSS } from '../lib/dates';
import type { TimerState } from '../types';

interface TimerWidgetProps {
  presets: readonly { label: string; sec: number }[];
  timer: TimerState;
  onSelectDuration: (sec: number) => void;
  onToggle: () => void;
  onReset: () => void;
  caption?: string;
}

export function TimerWidget({
  presets,
  timer,
  onSelectDuration,
  onToggle,
  onReset,
  caption = 'หายใจตามจังหวะที่สบาย ไม่ต้องกลั้นหรือฝืน',
}: TimerWidgetProps) {
  const progress =
    timer.durationSec > 0
      ? Math.min(100, Math.max(0, ((timer.durationSec - timer.remainingSec) / timer.durationSec) * 100))
      : 0;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {presets.map((p) => {
          const active = timer.durationSec === p.sec;
          return (
            <button
              key={p.sec}
              type="button"
              onClick={() => onSelectDuration(p.sec)}
              aria-pressed={active}
              className={`min-h-[40px] rounded-xl px-4 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div
        className="relative flex h-52 w-52 items-center justify-center"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={timer.durationSec}
        aria-valuenow={timer.durationSec - timer.remainingSec}
        aria-label={`เวลาคงเหลือ ${formatDurationMMSS(timer.remainingSec)}`}
      >
        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="var(--surface-soft)"
            strokeWidth="8"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>

        <div
          className={`flex h-36 w-36 flex-col items-center justify-center rounded-full bg-[var(--surface-soft)] ${
            timer.status === 'running' ? 'animate-breathe' : ''
          }`}
        >
          <span className="text-3xl font-semibold tracking-tight text-[var(--ink)] tabular-nums">
            {formatDurationMMSS(timer.remainingSec)}
          </span>
          <span className="mt-1 text-xs text-[var(--ink-muted)]">
            {timer.status === 'running'
              ? 'กำลังพักอยู่'
              : timer.status === 'paused'
                ? 'หยุดไว้ชั่วคราว'
                : timer.status === 'done'
                  ? 'ครบเวลาแล้ว'
                  : 'พร้อมเมื่อคุณพร้อม'}
          </span>
        </div>
      </div>

      <p className="mt-5 max-w-xs text-center text-sm text-[var(--ink-muted)]">{caption}</p>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
        >
          {timer.status === 'running' ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              หยุดชั่วคราว
            </>
          ) : timer.status === 'done' ? (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              เริ่มอีกรอบ
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              {timer.status === 'paused' ? 'พักต่อ' : 'เริ่มพัก'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="ตั้งเวลาใหม่"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          ตั้งใหม่
        </button>
      </div>
    </div>
  );
}
