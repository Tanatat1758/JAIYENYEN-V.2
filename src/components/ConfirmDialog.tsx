import { useEffect, useRef } from 'react';

export interface ConfirmOptions {
  title: string;
  text: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ConfirmDialogProps {
  options: ConfirmOptions | null;
  onResolve: (accepted: boolean) => void;
}

export function ConfirmDialog({ options, onResolve }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (options && !dialog.open) {
      dialog.showModal();
    } else if (!options && dialog.open) {
      dialog.close();
    }
  }, [options]);

  useEffect(() => {
    if (!options) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [options]);

  return (
    <dialog
      ref={ref}
      className="jyy-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onResolve(false);
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          onResolve(false);
        }
      }}
      aria-labelledby="jyy-confirm-title"
    >
      {options && (
        <div className="jyy-dialog-panel rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-xl">
          <h2 id="jyy-confirm-title" className="text-lg font-semibold text-[var(--ink)]">
            {options.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">{options.text}</p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onResolve(false)}
              className="min-h-[2.625rem] rounded-xl border border-[var(--line)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] cursor-pointer"
            >
              {options.cancelLabel ?? 'ยกเลิก'}
            </button>
            <button
              type="button"
              onClick={() => onResolve(true)}
              className={`min-h-[2.625rem] rounded-xl px-5 text-sm font-medium transition-colors cursor-pointer ${
                options.danger
                  ? 'bg-[var(--danger)] text-[var(--danger-fg)] hover:opacity-90'
                  : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {options.confirmLabel ?? 'ยืนยัน'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
