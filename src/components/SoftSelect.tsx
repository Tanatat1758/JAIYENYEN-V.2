import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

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
}

/** Theme-matched custom dropdown that slides down gently beneath the trigger */
export function SoftSelect<T extends string>({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  compact = false,
  className = '',
}: SoftSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const idx = options.findIndex((o) => o.value === value);
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % options.length
          : (idx - 1 + options.length) % options.length;
      onChange(options[nextIdx].value);
    }
  };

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
            ? 'min-h-[38px] min-w-[132px] px-3 text-sm'
            : 'min-h-[44px] px-3.5 py-2 text-[0.95rem]'
        } ${
          open
            ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
            : 'border-[var(--line)] bg-[var(--canvas)] text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[var(--surface)]'
        }`}
      >
        <span className="truncate">{selected?.label ?? ''}</span>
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
          className="animate-select-down absolute left-0 right-0 top-full z-40 mt-1.5 min-w-[168px] overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] p-1.5 shadow-[0_12px_32px_rgba(18,28,40,0.12)]"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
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
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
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
        </div>
      )}
    </div>
  );
}
