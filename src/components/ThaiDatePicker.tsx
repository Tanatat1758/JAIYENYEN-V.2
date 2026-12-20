import { useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, formatThaiDate, getTodayKey } from '../lib/dates';

interface ThaiDatePickerProps {
  value: string;
  onChange: (dateKey: string) => void;
  label?: string;
}

export function ThaiDatePicker({ value, onChange, label = 'เลือกวันที่' }: ThaiDatePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const today = getTodayKey();
  const isToday = value === today;

  const openNativePicker = () => {
    const el = inputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback to focus
      }
    }
    el.focus();
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1">
      <button
        type="button"
        onClick={() => onChange(addDays(value, -1))}
        aria-label="วันก่อนหน้า"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={openNativePicker}
          aria-label={`${label}: ${formatThaiDate(value, 'short')}`}
          className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] whitespace-nowrap cursor-pointer tabular-nums"
        >
          <Calendar className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          <span>{formatThaiDate(value, 'short')}</span>
          {isToday && (
            <span className="text-xs font-normal text-[var(--ink-subtle)]">· วันนี้</span>
          )}
        </button>
        <input
          ref={inputRef}
          type="date"
          value={value}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
      </div>

      <button
        type="button"
        onClick={() => onChange(addDays(value, 1))}
        aria-label="วันถัดไป"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] cursor-pointer"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
