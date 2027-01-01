import type { ReactNode } from 'react';
import { HelpCircle, Leaf, SlidersHorizontal } from 'lucide-react';
import { HOT_NAV_TOOLS, SLOW_NAV_TOOLS, getRouteMode } from '../lib/constants';
import type { RouteId, UserPrefs } from '../types';
import { ToolIcon } from './Icons';

interface AppShellProps {
  route: RouteId;
  prefs: UserPrefs;
  accountLabel?: string;
  onOpenAuth: () => void;
  onNavigate: (route: RouteId) => void;
  children: ReactNode;
}

export function AppShell({
  route,
  prefs,
  accountLabel,
  onOpenAuth,
  onNavigate,
  children,
}: AppShellProps) {
  const mode = getRouteMode(route);
  const isNeutral = mode === 'neutral';
  const tools = mode === 'hot' ? HOT_NAV_TOOLS : mode === 'slow' ? SLOW_NAV_TOOLS : [];

  return (
    <div className="relative min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Opt-in calm ambient shapes (off by default to protect sensory-sensitive users) */}
      {prefs.ambientEffects && !prefs.reduceMotion && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 no-print" aria-hidden="true">
          <div
            className="animate-ambient-drift absolute -top-16 right-[10%] h-72 w-72 rounded-full blur-3xl"
            style={{
              background:
                mode === 'hot'
                  ? 'rgba(235, 146, 96, 0.16)'
                  : mode === 'slow'
                    ? 'rgba(116, 174, 232, 0.16)'
                    : 'rgba(160, 176, 192, 0.1)',
            }}
          />
          <div
            className="animate-ambient-drift absolute bottom-[10%] -left-16 h-64 w-64 rounded-full blur-3xl"
            style={{
              animationDelay: '-7s',
              background:
                mode === 'hot'
                  ? 'rgba(244, 186, 134, 0.14)'
                  : mode === 'slow'
                    ? 'rgba(148, 200, 240, 0.15)'
                    : 'rgba(180, 188, 196, 0.08)',
            }}
          />
        </div>
      )}

      {/* Single-row compact sticky header (56px mobile / 64px desktop) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-[var(--line)] bg-[var(--canvas)]/90 backdrop-blur-md no-print">
        <div className="mx-auto flex h-full max-w-[75rem] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Clean single-line wordmark */}
          <a
            href="#choose"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('choose');
            }}
            className="inline-flex items-center gap-2.5 text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Leaf className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight">ใจเย็นเย็น</span>
          </a>

          {/* Zone 2: Minimal text links on desktop */}
          <nav
            aria-label="ลิงก์หลัก"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ink-muted)]"
          >
            <button
              type="button"
              onClick={() => onNavigate('choose')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink)] cursor-pointer ${
                route === 'choose' ? 'text-[var(--ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2' : ''
              }`}
            >
              เลือกโหมด
            </button>
            {mode !== 'slow' && (
              <button
                type="button"
                onClick={() => onNavigate('hot-home')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink)] cursor-pointer ${
                  mode === 'hot' ? 'text-[var(--accent-ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2' : ''
                }`}
              >
                ใจร้อนร้อน
              </button>
            )}
            {mode !== 'hot' && (
              <button
                type="button"
                onClick={() => onNavigate('slow-overview')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink)] cursor-pointer ${
                  mode === 'slow' ? 'text-[var(--accent-ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2' : ''
                }`}
              >
                ใจค่อยค่อย
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[var(--ink)] cursor-pointer ${
                route === 'about' ? 'text-[var(--ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2' : ''
              }`}
            >
              เกี่ยวกับ
            </button>
          </nav>

          {/* Zone 3: Compact utility actions — Help (?) ALWAYS visible on mobile */}
          <div className="flex items-center gap-1.5 shrink-0">

            <button
              type="button"
              onClick={() => onNavigate('help')}
              aria-label="ความช่วยเหลือและสายด่วน"
              aria-current={route === 'help' ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                route === 'help'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
              }`}
            >
              <HelpCircle className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="ตั้งค่า"
              aria-current={route === 'settings' ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                route === 'settings'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
              }`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main layout */}
      <div
        className={`relative z-10 mx-auto w-full flex-1 px-4 sm:px-6 ${
          isNeutral
            ? 'max-w-[61.25rem] py-8 sm:py-12'
            : 'max-w-[75rem] py-4 sm:py-7 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-8'
        }`}
      >
        {!isNeutral && (
          <>
            {/* Mobile compact single-line horizontal tool strip (non-sticky so scrolling stays airy) */}
            <nav
              aria-label={mode === 'hot' ? 'เครื่องมือใจร้อนร้อน' : 'เครื่องมือใจค่อยค่อย'}
              className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden no-print"
            >
              {tools.map((tool) => {
                const active = route === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onNavigate(tool.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-soft)]'
                    }`}
                  >
                    <ToolIcon name={tool.icon} className="h-4 w-4" />
                    <span>{tool.shortLabel}</span>
                  </button>
                );
              })}
            </nav>

            {/* Desktop sidebar navigation */}
            <aside className="hidden lg:block no-print">
              <div className="sticky top-24">
                <p className="mb-3 px-3 text-xs font-medium text-[var(--ink-subtle)]">
                  {mode === 'hot' ? 'โหมดใจร้อนร้อน' : 'โหมดใจค่อยค่อย'}
                </p>
                <nav
                  aria-label={mode === 'hot' ? 'เครื่องมือใจร้อนร้อน' : 'เครื่องมือใจค่อยค่อย'}
                  className="flex flex-col gap-1"
                >
                  {tools.map((tool) => {
                    const active = route === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => onNavigate(tool.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-[2.625rem] w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <ToolIcon name={tool.icon} className="h-[17px] w-[17px] shrink-0" />
                        <span>{tool.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <div className="my-5 border-t border-[var(--line)]" />

                <p className="px-3 text-xs leading-relaxed text-[var(--ink-subtle)]">
                  {mode === 'hot'
                    ? 'ข้อความในโหมดนี้เก็บไว้เฉพาะรอบนี้ รีเฟรชเมื่อไรจะหายไปทันที'
                    : 'เลือกวิธีเก็บข้อมูลแบบไม่บันทึก หรือเข้ารหัสในเครื่องได้ด้านล่าง'}
                </p>

                <button
                  type="button"
                  onClick={() => onNavigate(mode === 'hot' ? 'hot-trash' : 'slow-data')}
                  aria-current={route === 'hot-trash' || route === 'slow-data' ? 'page' : undefined}
                  className={`mt-3 flex min-h-[2.375rem] w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                    route === 'hot-trash' || route === 'slow-data'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                      : 'text-[var(--ink-subtle)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  <ToolIcon
                    name={mode === 'hot' ? 'trash' : 'database'}
                    className="h-[15px] w-[15px] shrink-0"
                  />
                  <span>{mode === 'hot' ? 'ถังพักข้อความ' : 'ดูแลข้อมูลในเครื่อง'}</span>
                </button>
              </div>
            </aside>
          </>
        )}

        <main id="main-content" className="min-w-0">
          {children}
        </main>
      </div>

      {/* Quiet minimal footer */}
      <footer className="relative z-10 border-t border-[var(--line)] py-6 no-print">
        <div className="mx-auto flex max-w-[75rem] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 text-xs text-[var(--ink-subtle)]">
          <span>ใจเย็นเย็น · เครื่องมือดูแลใจในชีวิตประจำวัน ไม่ใช่บริการทางการแพทย์หรือการวินิจฉัย</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              {accountLabel ? `บัญชี: ${accountLabel}` : 'บัญชี (ไม่บังคับ)'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              สายด่วน 1323 / 1669
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              เกี่ยวกับเว็บไซต์
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
