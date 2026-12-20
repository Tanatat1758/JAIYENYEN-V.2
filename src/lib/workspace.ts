import {
  BUBBLE_COUNT,
  JOURNAL_PROMPTS,
  REST_ACTIVITIES,
  REST_FEELINGS,
  STATUS_LABELS,
} from './constants';
import type {
  GoalCategory,
  GoalItem,
  GoalStatus,
  HistoryEvent,
  JournalEntry,
  SlowWorkspace,
  TimeSlot,
} from '../types';
import { isValidDateKey } from './dates';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'planned',
  'done',
  'partial',
  'skipped',
  'postponed',
]);

const VALID_CATEGORIES: ReadonlySet<string> = new Set([
  'personal',
  'study',
  'work',
  'health',
  'relationship',
  'other',
]);

const VALID_TIME_SLOTS: ReadonlySet<string> = new Set([
  'flexible',
  'morning',
  'afternoon',
  'evening',
]);

export function createEmptyWorkspace(): SlowWorkspace {
  return {
    goals: [],
    checkIns: {},
    journals: {},
    remembered: [],
    restLogs: [],
  };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function hasWorkspaceData(ws: SlowWorkspace): boolean {
  return (
    ws.goals.length > 0 ||
    Object.keys(ws.checkIns).length > 0 ||
    Object.keys(ws.journals).length > 0 ||
    ws.remembered.length > 0 ||
    ws.restLogs.length > 0
  );
}

export function getBubbleGridLayout(width: number): { cols: number; rows: number; count: number } {
  const cols = width <= 420 ? 4 : 6;
  return {
    cols,
    rows: BUBBLE_COUNT / cols,
    count: BUBBLE_COUNT,
  };
}

export function sanitizeWorkspace(input: unknown): SlowWorkspace {
  if (!input || typeof input !== 'object') return createEmptyWorkspace();
  const raw = input as Record<string, unknown>;

  const goals: GoalItem[] = Array.isArray(raw.goals)
    ? raw.goals
        .filter((g): g is Record<string, unknown> => !!g && typeof g === 'object')
        .map((g) => ({
          id: typeof g.id === 'string' && g.id ? g.id : createId('goal'),
          title: typeof g.title === 'string' ? g.title.trim().slice(0, 140) : '',
          plannedDate:
            typeof g.plannedDate === 'string' && isValidDateKey(g.plannedDate)
              ? g.plannedDate
              : '',
          category: VALID_CATEGORIES.has(String(g.category))
            ? (g.category as GoalCategory)
            : 'personal',
          timeSlot: VALID_TIME_SLOTS.has(String(g.timeSlot))
            ? (g.timeSlot as TimeSlot)
            : 'flexible',
          status: VALID_STATUSES.has(String(g.status))
            ? (g.status as GoalStatus)
            : 'planned',
          note: typeof g.note === 'string' ? g.note.slice(0, 400) : '',
          updatedAt: typeof g.updatedAt === 'number' ? g.updatedAt : Date.now(),
        }))
        .filter((g) => g.title.length > 0 && g.plannedDate.length > 0)
    : [];

  const checkIns: SlowWorkspace['checkIns'] = {};
  if (raw.checkIns && typeof raw.checkIns === 'object') {
    for (const [key, val] of Object.entries(raw.checkIns as Record<string, unknown>)) {
      if (!isValidDateKey(key) || !val || typeof val !== 'object') continue;
      const item = val as Record<string, unknown>;
      const lvl = Number(item.level);
      if (!Number.isInteger(lvl) || lvl < 1 || lvl > 5) continue;
      checkIns[key] = {
        dateKey: key,
        level: lvl as 1 | 2 | 3 | 4 | 5,
        note: typeof item.note === 'string' ? item.note.slice(0, 400) : '',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      };
    }
  }

  const journals: SlowWorkspace['journals'] = {};
  if (raw.journals && typeof raw.journals === 'object') {
    for (const [key, val] of Object.entries(raw.journals as Record<string, unknown>)) {
      if (!isValidDateKey(key) || !val || typeof val !== 'object') continue;
      const item = val as Record<string, unknown>;
      journals[key] = {
        dateKey: key,
        tried: typeof item.tried === 'string' ? item.tried.slice(0, 1200) : '',
        needed: typeof item.needed === 'string' ? item.needed.slice(0, 1200) : '',
        neededHints: Array.isArray(item.neededHints)
          ? item.neededHints.filter((h): h is string => typeof h === 'string').slice(0, 10)
          : [],
        thankSelf: typeof item.thankSelf === 'string' ? item.thankSelf.slice(0, 1200) : '',
        freeNote: typeof item.freeNote === 'string' ? item.freeNote.slice(0, 1800) : '',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      };
    }
  }

  const remembered = Array.isArray(raw.remembered)
    ? raw.remembered
        .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
        .map((r) => ({
          id: typeof r.id === 'string' && r.id ? r.id : createId('mem'),
          dateKey:
            typeof r.dateKey === 'string' && isValidDateKey(r.dateKey) ? r.dateKey : '',
          promptLabel: typeof r.promptLabel === 'string' ? r.promptLabel.slice(0, 120) : '',
          text: typeof r.text === 'string' ? r.text.trim().slice(0, 800) : '',
          createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
        }))
        .filter((r) => r.text.length > 0 && r.dateKey.length > 0)
    : [];

  const restLogs = Array.isArray(raw.restLogs)
    ? raw.restLogs
        .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
        .map((r) => ({
          id: typeof r.id === 'string' && r.id ? r.id : createId('rest'),
          dateKey:
            typeof r.dateKey === 'string' && isValidDateKey(r.dateKey) ? r.dateKey : '',
          activity: typeof r.activity === 'string' ? r.activity : 'breathe',
          durationSec: Math.max(0, Math.min(36000, Number(r.durationSec) || 0)),
          feelingAfter: typeof r.feelingAfter === 'string' ? r.feelingAfter : 'same',
          note: typeof r.note === 'string' ? r.note.slice(0, 400) : '',
          createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
        }))
        .filter((r) => r.dateKey.length > 0)
    : [];

  return { goals, checkIns, journals, remembered, restLogs };
}

export function hasJournalContent(entry: Partial<JournalEntry>): boolean {
  return Boolean(
    entry.tried?.trim() ||
      entry.needed?.trim() ||
      entry.thankSelf?.trim() ||
      entry.freeNote?.trim() ||
      (entry.neededHints && entry.neededHints.length > 0)
  );
}

export function getDaySummary(ws: SlowWorkspace, dateKey: string) {
  const dayGoals = ws.goals.filter((g) => g.plannedDate === dateKey);
  const triedCount = dayGoals.filter((g) => g.status === 'done' || g.status === 'partial').length;
  const hasJournal = Boolean(ws.journals[dateKey] && hasJournalContent(ws.journals[dateKey]));
  const hasCheckIn = Boolean(ws.checkIns[dateKey]);
  const dayRestCount = ws.restLogs.filter((r) => r.dateKey === dateKey).length;
  return {
    goalsTotal: dayGoals.length,
    triedCount,
    hasJournal,
    hasCheckIn,
    dayRestCount,
    hasAny: dayGoals.length > 0 || hasJournal || hasCheckIn || dayRestCount > 0,
  };
}

export function buildHistoryEvents(
  ws: SlowWorkspace,
  fromDate: string,
  toDate: string
): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  const inRange = (d: string) =>
    (!fromDate || d >= fromDate) && (!toDate || d <= toDate);

  for (const ci of Object.values(ws.checkIns)) {
    if (!inRange(ci.dateKey)) continue;
    events.push({
      id: `ci_${ci.dateKey}`,
      dateKey: ci.dateKey,
      kind: 'checkin',
      title: `เช็กพลังระดับ ${ci.level}/5`,
      detail: ci.note || 'บันทึกความรู้สึกสั้นๆ ของวัน',
      timestamp: ci.updatedAt,
    });
  }

  for (const g of ws.goals) {
    if (!inRange(g.plannedDate)) continue;
    events.push({
      id: `g_${g.id}`,
      dateKey: g.plannedDate,
      kind: 'goal',
      title: g.title,
      detail: g.note || 'ก้าวเล็กๆ ของวัน',
      statusLabel: STATUS_LABELS[g.status],
      timestamp: g.updatedAt,
    });
  }

  for (const j of Object.values(ws.journals)) {
    if (!inRange(j.dateKey) || !hasJournalContent(j)) continue;
    const snippet =
      JOURNAL_PROMPTS.map((p) => j[p.key].trim()).find((v) => v.length > 0) ||
      (j.neededHints.length > 0 ? `ต้องการ: ${j.neededHints.join(', ')}` : '');
    events.push({
      id: `j_${j.dateKey}`,
      dateKey: j.dateKey,
      kind: 'journal',
      title: 'บันทึกถึงตัวเอง',
      detail: snippet.slice(0, 120),
      timestamp: j.updatedAt,
    });
  }

  for (const r of ws.restLogs) {
    if (!inRange(r.dateKey)) continue;
    const act = REST_ACTIVITIES.find((a) => a.id === r.activity)?.label ?? 'พักผ่อน';
    const feel = REST_FEELINGS.find(([id]) => id === r.feelingAfter)?.[1] ?? r.feelingAfter;
    const mins = Math.max(1, Math.round(r.durationSec / 60));
    events.push({
      id: `r_${r.id}`,
      dateKey: r.dateKey,
      kind: 'rest',
      title: `${act} (${mins} นาที)`,
      detail: r.note || feel,
      timestamp: r.createdAt,
    });
  }

  for (const m of ws.remembered) {
    if (!inRange(m.dateKey)) continue;
    events.push({
      id: `m_${m.id}`,
      dateKey: m.dateKey,
      kind: 'remembered',
      title: `เก็บไว้จำ · ${m.promptLabel}`,
      detail: m.text.slice(0, 120),
      timestamp: m.createdAt,
    });
  }

  return events.sort((a, b) => {
    if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
    return b.timestamp - a.timestamp;
  });
}
