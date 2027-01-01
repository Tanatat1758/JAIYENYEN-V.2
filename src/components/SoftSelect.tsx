import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, PenLine } from 'lucide-react';

export interface SoftSelectOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

interface SoftSelectProps<T extends string> {
  id?: string;
  ariaLabel?: string;
  value: T;
  options: readonly SoftSelectOption<T>[];
  onChange: (next: T) => void;
  compact?: boolean;
  className?: string;
  allowCustom?: boolean;
  customOptionLabel?: string;
  customPlaceholder?: string;
  maxCustomLength?: number;
}

const TAP_MOVE_THRESHOLD_PX = 10;

/** Theme-matched custom dropdown that slides down gently beneath the trigger */
export function SoftSelect<T extends string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  compact = false,
  className = '',
  allowCustom = false,
  customOptionLabel = 'พิมพ์เอง',
  customPlaceholder = 'พิมพ์ตัวเลือกของคุณ...',
  maxCustomLength = 60,
}: SoftSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [isTypingCustom, setIsTypingCustom] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const customDraftRef = useRef(customDraft);
  const pointerStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    outside: boolean;
  } | null>(null);
  const listboxId = useId();

  customDraftRef.current = customDraft;

  const matchedOption = options.find((opt) => opt.value === value);
  const isCustomValue = allowCustom && !matchedOption && value.trim().length > 0;
  const displayLabel = matchedOption?.label ?? (isCustomValue ? value : options[0]?.label ?? '');

  const commitCustomValue = (raw: string, restoreFocus = false) => {
    const trimmed = raw.trim().slice(0, maxCustomLength);
    if (trimmed.length > 0) {
      onChange(trimmed as T);
    }
    setIsTypingCustom(false);
    setCustomDraft('');
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0);
    }
  };

  const cancelCustomTyping = (restoreFocus = false) => {
    setIsTypingCustom(false);
    setCustomDraft('');
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0);
    }
  };

  // Close only on genuine outside tap (ignore touch drag / scroll gestures)
  useEffect(() => {
    if (!open) return;
    pointerStartRef.current = null;

    const handlePointerDown = (e: PointerEvent) => {
      const outside = Boolean(containerRef.current && !containerRef.current.contains(e.target as Node));
      pointerStartRef.current = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        outside,
      };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      if (!start || start.pointerId !== e.pointerId || !start.outside) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved < TAP_MOVE_THRESHOLD_PX) {
        setOpen(false);
      }
    };

    const handlePointerCancel = () => {
      pointerStartRef.current = null;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('pointercancel', handlePointerCancel);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerCancel);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Same tap-only detection while typing a custom option so scrolling doesn't close the input
  useEffect(() => {
    if (!isTypingCustom) return;
    pointerStartRef.current = null;
    customInputRef.current?.focus();
    customInputRef.current?.select();

    const handlePointerDown = (e: PointerEvent) => {
      const outside = Boolean(containerRef.current && !containerRef.current.contains(e.target as Node));
      pointerStartRef.current = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        outside,
      };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      if (!start || start.pointerId !== e.pointerId || !start.outside) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved < TAP_MOVE_THRESHOLD_PX) {
        commitCustomValue(customDraftRef.current, false);
      }
    };

    const handlePointerCancel = () => {
      pointerStartRef.current = null;
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [isTypingCustom]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (options.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const idx = options.findIndex((o) => o.value === value);
      const nextIdx =
        idx < 0
          ? e.key === 'ArrowDown'
            ? 0
            : options.length - 1
          : e.key === 'ArrowDown'
            ? (idx + 1) % options.length
            : (idx - 1 + options.length) % options.length;
      onChange(options[nextIdx].value);
    }
  };

  if (isTypingCustom) {
    return (
      <div ref={containerRef} className={`relative z-30 flex items-center gap-1.5 ${className}`}>
        <input
          ref={customInputRef}
          id={id}
          type="text"
          autoFocus
          value={customDraft}
          maxLength={maxCustomLength}
          aria-label={ariaLabel ? `${ariaLabel} (${customOptionLabel})` : customOptionLabel}
          placeholder={customPlaceholder}
          onChange={(e) => setCustomDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              commitCustomValue(customDraft, true);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              cancelCustomTyping(true);
            }
          }}
          className={`min-w-0 flex-1 rounded-xl border border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none ${
            compact ? 'min-h-[2.375rem] px-3 text-sm' : 'min-h-11 px-3.5 py-2 text-[0.95rem]'
          }`}
        />
        <button
          type="button"
          aria-label="ยืนยัน"
          onClick={() => commitCustomValue(customDraft, true)}
          className={`flex shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer ${
            compact ? 'h-[2.375rem] w-[2.375rem]' : 'h-11 w-11'
          }`}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative ${open ? 'z-30' : 'z-10'} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border text-left transition-colors cursor-pointer focus:border-[var(--accent)] focus:outline-none ${
          compact
            ? 'min-h-[2.375rem] min-w-[8.25rem] px-3 text-sm'
            : 'min-h-11 px-3.5 py-2 text-[0.95rem]'
        } ${
          open
            ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
            : 'border-[var(--line)] bg-[var(--canvas)] text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[var(--surface)]'
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--ink-subtle)] transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="animate-select-down absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[16rem] min-w-[10.5rem] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] p-1.5 shadow-[0_12px_32px_rgba(18,28,40,0.12)]"
        >
          {options.map((opt) => {
            const isSelected = !isCustomValue && opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent-ink)]'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-soft)]'
                }`}
              >
                <span className="min-w-0 truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                )}
              </button>
            );
          })}

          {allowCustom && (
            <>
              <div className="my-1 border-t border-[var(--line)]" role="separator" />
              <button
                type="button"
                role="option"
                aria-selected={isCustomValue}
                onClick={() => {
                  setCustomDraft(isCustomValue ? value : '');
                  setOpen(false);
                  setIsTypingCustom(true);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                  isCustomValue
                    ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent-ink)]'
                    : 'text-[var(--accent-ink)] hover:bg-[var(--surface-soft)]'
                }`}
              >
                <span className="inline-flex min-w-0 items-center gap-2 truncate">
                  <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{customOptionLabel}</span>
                </span>
                {isCustomValue && (
                  <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                )}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
